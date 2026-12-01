import {
  bigint,
  boolean,
  integer,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { Region } from "@unicum.gg/wargaming";

/**
 * Who holds Marks of Excellence on a vehicle: the best holders of each mark
 * level, precomputed nightly by the same walk that fills `*_top_players_by_tank`
 * and the holder counts in `*_tank_stats`.
 *
 * **Ridden on that walk rather than read live**, because "who holds three marks
 * on this tank" needs the latest snapshot of every (player, vehicle) pair, and
 * `*_tank_snapshots` has no index by vehicle: the walk is the one job licensed
 * to read it whole. It inherits the walk's floor of a hundred battles on the
 * vehicle, which is the same floor the counts beside it on the Marks tab are
 * taken over, so the two cannot disagree about who is a holder.
 *
 * One ranking per vehicle (`rank` runs across the levels): the three-mark
 * holders by how few battles the mark took (`markedBy`), ties broken on
 * combined damage per battle, which is what the marks themselves are measured
 * on, then the two-mark and one-mark holders the same way where there are not
 * enough three-mark ones to fill it. Capped at 500, because a page cannot show
 * the twenty thousand three-mark holders of an IS-7 anyway and the fastest are
 * the ones worth reading.
 */
export function makeTopMarksByTankTable(region: string) {
  return pgTable(
    `${region}_top_marks_by_tank`,
    {
      tankId: bigint("tank_id", { mode: "number" }).notNull(),
      // 1, 2 or 3: the marks on the gun, exactly (not "at least").
      marks: smallint("marks").notNull(),
      rank: integer("rank").notNull(),
      accountId: bigint("account_id", { mode: "number" }).notNull(),
      nickname: text("nickname").notNull(),
      // No clan here, unlike the rating boards: it is joined on read from our
      // own players and clans, where the rating boards ask Wargaming for it.
      // Three hundred rows a vehicle would be thousands more calls a night.
      battles: integer("battles").notNull(),
      avgDamage: real("avg_damage").notNull(),
      // Spotting plus tracking assistance per battle, the half of combined
      // damage the damage column does not show.
      avgAssist: real("avg_assist").notNull(),
      winrate: real("winrate").notNull(),
      // The player's ratings on this vehicle. Null where a rating has no
      // expected values for it.
      wn7: real("wn7"),
      wn8: real("wn8"),
      wnx: real("wnx"),
      // Battles on the vehicle at the first snapshot already carrying this
      // many marks: an upper bound on what the mark took, never an estimate.
      // Marks are read from the portal now and then and carried forward in
      // between, so the mark can have landed anywhere since the read before.
      markedBy: integer("marked_by").notNull(),
      // Whether an earlier snapshot showed fewer marks, i.e. the mark landed
      // while we were tracking the vehicle. False means it was already there
      // the first time we saw the vehicle, so `markedBy` says when we started
      // looking rather than when it was earned.
      markObserved: boolean("mark_observed").notNull(),
      computedAt: timestamp("computed_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
    },
    (t) => [primaryKey({ columns: [t.tankId, t.marks, t.rank] })],
  );
}

export type TopMarksByTankTable = ReturnType<typeof makeTopMarksByTankTable>;

export const topMarksByTankByRegion: Record<Region, TopMarksByTankTable> = {
  [Region.EU]: makeTopMarksByTankTable(Region.EU),
  [Region.NA]: makeTopMarksByTankTable(Region.NA),
  [Region.ASIA]: makeTopMarksByTankTable(Region.ASIA),
  [Region.CN]: makeTopMarksByTankTable(Region.CN),
  [Region.RU]: makeTopMarksByTankTable(Region.RU),
};
