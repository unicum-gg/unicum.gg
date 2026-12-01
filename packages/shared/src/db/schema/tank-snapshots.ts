import {
  bigint,
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  timestamp,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { Region } from "@unicum.gg/wargaming";
import { type PlayersTable, playersByRegion } from "./players";

export function makeTankSnapshotsTable(
  region: string,
  players: PlayersTable,
) {
  return pgTable(
    `${region}_tank_snapshots`,
    {
      playerId: integer("player_id")
        .notNull()
        .references(() => players.id, { onDelete: "cascade" }),
      tankId: integer("tank_id").notNull(),
      takenAt: timestamp("taken_at", { withTimezone: true })
        .notNull()
        .defaultNow(),

      battles: integer("battles").notNull(),
      wins: integer("wins").notNull(),
      damageDealt: bigint("damage_dealt", { mode: "number" }).notNull(),
      spotted: integer("spotted").notNull(),
      frags: integer("frags").notNull(),
      droppedCapturePoints: integer("dropped_capture_points").notNull(),
      radioAssistedDamage: bigint("radio_assisted_damage", {
        mode: "number",
      }).notNull(),
      trackAssistedDamage: bigint("track_assisted_damage", {
        mode: "number",
      }).notNull(),
      // Nullable because old snapshots predate these columns; backfill happens
      // organically as the snapshot cron writes new rows with the values from
      // WG's tanks/stats API.
      xp: bigint("xp", { mode: "number" }),
      markOfMastery: integer("mark_of_mastery"),
      // Marks of Excellence on the gun (0-3). Sourced from the WoT portal
      // (`/wotup/profile/vehicles/list/`), not the public API, so it is only set
      // on refreshes that reach the portal; nullable + organically backfilled.
      marksOnGun: integer("marks_on_gun"),
      /**
       * Progress towards the next mark of excellence, 0 to 100, two decimals.
       *
       * Kept on the snapshot and not only on the current row, because the
       * progress is a thing to watch MOVE: a column here turns the series of
       * snapshots we already take into the history of a mark being earned,
       * which is what somebody grinding one actually wants to see.
       *
       * Only ever known for an account running the mod. Neither Wargaming's
       * public API nor the portal carries it; it lives in the client's own
       * vehicle dossier. Null is "nobody has told us", which is most rows.
       */
      markPercent: real("mark_percent"),
      // Added later for the per-tank server-average table (KDR, Hit%, Pen%,
      // Blocked, Survival). Nullable + organically backfilled, same as xp above.
      // `damageBlocked` is a cumulative total: WG only exposes the per-battle
      // average, so we store average * battles to match the other counters.
      survivedBattles: integer("survived_battles"),
      hits: integer("hits"),
      shots: integer("shots"),
      piercings: integer("piercings"),
      damageBlocked: bigint("damage_blocked", { mode: "number" }),
      // The rest of the in-game vehicle record (Service Record → Statistics),
      // so a player's page can show what the game shows for that tank. Same
      // deal as above: nullable, organically backfilled, and free to fetch
      // since they ride the `tanks/stats` call we already make.
      damageReceived: bigint("damage_received", { mode: "number" }),
      capturePoints: integer("capture_points"),
      stunNumber: integer("stun_number"),
      stunAssistedDamage: bigint("stun_assisted_damage", { mode: "number" }),
      // Wargaming's "armor use efficiency", the one value here that is a ratio
      // rather than a counter: it cannot be summed across tanks or diffed
      // between two snapshots, only read as-is for the tank it belongs to.
      // Kept from the API rather than derived from blocked/received so the
      // number on the page is the number in the client.
      tankingFactor: real("tanking_factor"),
      // The game's "Record Score": the best single battle on this tank. Maxima,
      // so like `tanking_factor` they must never be diffed between snapshots;
      // unlike it they do survive an aggregate, as a max of maxima. Wargaming
      // exposes no per-tank maximum damage, so that line of the game's block
      // has no column here.
      maxXp: integer("max_xp"),
      maxFrags: integer("max_frags"),
      // Draws, which the profile's 24h/7d/30d columns need now that they are
      // diffed from the vehicles rather than from the account (Wargaming only
      // refreshes the account record when the player logs out). Losses are
      // battles minus wins minus draws, so they need no column. Null on every
      // row written before migration 0142: a period whose baseline is such a
      // row has no draws to report, rather than a zero.
      draws: integer("draws"),
    },
    (t) => [
      index(`${region}_tank_snapshots_player_taken_idx`).on(
        t.playerId,
        t.takenAt,
      ),
      // The access path for `carryForwardMarks`. Its column order IS the
      // query's own, so `DISTINCT ON (tank_id)` walks the index and takes the
      // first entry per tank with no sort, and `battles` is a key column rather
      // than a payload because it breaks ties between rows sharing a `taken_at`.
      //
      // ON EU THIS INDEX DOES NOT EXIST, and putting it back needs a reason
      // better than the one that built it. Migration 0147 carries the numbers:
      // at 5,145 MB against a 2,816 MB `shared_buffers` it evicted the heap
      // pages the other readers of this table need, and cost 33.0ms per
      // insertion into this table: 24.7ms saved on the marks query against
      // 45.9ms lost on the per-tank stats read, which runs 4.3x as often, and
      // 11.8ms lost on the write, which never stops. The planner's choice never
      // changed, so it was the buffer pool and not the plan.
      //
      // NA and Asia keep theirs provisionally, at 918 MB and 473 MB, and are
      // not yet proven positive either.
      //
      // The deployed indexes also carry `INCLUDE ("marks_on_gun")`, which makes
      // the scan read no heap at all and which drizzle-orm 0.45 cannot express,
      // so the migrations are authoritative for this one and not this file.
      index(`${region}_tank_snapshots_marks_idx`)
        .on(t.playerId, t.tankId, t.takenAt.desc(), t.battles.desc())
        .where(sql`${t.marksOnGun} IS NOT NULL`),
      // (player, tank, battles) IS the identity of a row: the same counter state
      // for the same tank is the same observation. A surrogate `serial` id used
      // to carry the primary key, but it bought nothing (nothing referenced it,
      // it only broke ties between rows sharing a `taken_at`) and its 4-byte
      // counter ran out on EU at 2.1B rows, which stopped every tank write dead
      // (migration 0061). The natural key has no ceiling.
      primaryKey({ columns: [t.playerId, t.tankId, t.battles] }),
    ],
  );
}

export type TankSnapshotsTable = ReturnType<typeof makeTankSnapshotsTable>;
export type TankSnapshot = TankSnapshotsTable["$inferSelect"];
export type NewTankSnapshot = TankSnapshotsTable["$inferInsert"];

export const tankSnapshotsByRegion: Record<Region, TankSnapshotsTable> = {
  [Region.EU]: makeTankSnapshotsTable(Region.EU, playersByRegion[Region.EU]),
  [Region.NA]: makeTankSnapshotsTable(Region.NA, playersByRegion[Region.NA]),
  [Region.ASIA]: makeTankSnapshotsTable(
    Region.ASIA,
    playersByRegion[Region.ASIA],
  ),
  [Region.CN]: makeTankSnapshotsTable(
    Region.CN,
    playersByRegion[Region.CN],
  ),
  [Region.RU]: makeTankSnapshotsTable(
    Region.RU,
    playersByRegion[Region.RU],
  ),
};
