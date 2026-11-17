import {
  bigint,
  index,
  integer,
  pgTable,
  serial,
  timestamp,
} from "drizzle-orm/pg-core";
import { Region } from "@unicum.gg/wargaming";
import { type ClansTable, clansByRegion } from "./clans";

export function makeClanSnapshotsTable(region: string, clans: ClansTable) {
  return pgTable(
    `${region}_clan_snapshots`,
    {
      id: serial("id").primaryKey(),
      clanId: bigint("clan_id", { mode: "number" })
        .notNull()
        .references(() => clans.id, { onDelete: "cascade" }),
      takenAt: timestamp("taken_at", { withTimezone: true })
        .notNull()
        .defaultNow(),

      eloT6: integer("elo_t6"),
      skirmishBattlesT6: integer("skirmish_battles_t6"),
      skirmishWinsT6: integer("skirmish_wins_t6"),

      eloT8: integer("elo_t8"),
      skirmishBattlesT8: integer("skirmish_battles_t8"),
      skirmishWinsT8: integer("skirmish_wins_t8"),

      eloT10: integer("elo_t10"),
      skirmishBattlesT10: integer("skirmish_battles_t10"),
      skirmishWinsT10: integer("skirmish_wins_t10"),

      // Tier XI carries no ELO column because Wargaming publishes none for it.
      skirmishBattlesT11: integer("skirmish_battles_t11"),
      skirmishWinsT11: integer("skirmish_wins_t11"),

      advancesBattlesT10: integer("advances_battles_t10"),
      advancesWinsT10: integer("advances_wins_t10"),

      gmEloT10: integer("gm_elo_t10"),
      gmBattlesT10: integer("gm_battles_t10"),
      gmWinsT10: integer("gm_wins_t10"),
      gmEloT8: integer("gm_elo_t8"),
      gmBattlesT8: integer("gm_battles_t8"),
      gmWinsT8: integer("gm_wins_t8"),
      gmEloT6: integer("gm_elo_t6"),
      gmBattlesT6: integer("gm_battles_t6"),
      gmWinsT6: integer("gm_wins_t6"),
      gmProvinces: integer("gm_provinces"),
    },
    (t) => [
      index(`${region}_clan_snapshots_clan_id_taken_at_idx`).on(
        t.clanId,
        t.takenAt,
      ),
    ],
  );
}

export type ClanSnapshotsTable = ReturnType<typeof makeClanSnapshotsTable>;
export type ClanSnapshot = ClanSnapshotsTable["$inferSelect"];
export type NewClanSnapshot = ClanSnapshotsTable["$inferInsert"];

export const clanSnapshotsByRegion: Record<Region, ClanSnapshotsTable> = {
  [Region.EU]: makeClanSnapshotsTable(Region.EU, clansByRegion[Region.EU]),
  [Region.NA]: makeClanSnapshotsTable(Region.NA, clansByRegion[Region.NA]),
  [Region.ASIA]: makeClanSnapshotsTable(Region.ASIA, clansByRegion[Region.ASIA]),
  [Region.CN]: makeClanSnapshotsTable(Region.CN, clansByRegion[Region.CN]),
  [Region.RU]: makeClanSnapshotsTable(Region.RU, clansByRegion[Region.RU]),
};
