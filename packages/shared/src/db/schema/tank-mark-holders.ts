import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  timestamp,
} from "drizzle-orm/pg-core";
import { Region } from "@unicum.gg/wargaming";

/**
 * Every Marks of Excellence level we have seen a player hold on a vehicle, with
 * how few battles it took: what a vehicle's Marks tab ranks.
 *
 * **Written when a mark is written, never rebuilt from the snapshots**, and the
 * reason is the floor. The list used to ride the nightly `top-players-by-tank`
 * walk, which reads only rows at a hundred battles or more (the one predicate
 * that keeps that walk affordable), so a player who three-marked a gun in
 * eighty battles was in neither the list nor its count. Measured on the
 * FV4602 Victorious on 2026-12-08, four days after its release: 12 three-mark
 * holders in the snapshots, three on the page, the seven fastest all under the
 * floor. A mark only ever enters our data at three places (a portal read on a
 * refresh, the marks cron, the mod's garage), so each of them records here and
 * the tab reads this table: no floor, and no night to wait for.
 *
 * One row per level reached, so the list can fall back to two marks and one
 * where a vehicle has too few three-mark holders, and a player who climbs keeps
 * the battles each level took. Marks never come off a gun, so a row, once
 * written, is never moved: the first sighting is the record.
 */
export function makeTankMarkHoldersTable(region: string) {
  return pgTable(
    `${region}_tank_mark_holders`,
    {
      tankId: integer("tank_id").notNull(),
      accountId: bigint("account_id", { mode: "number" }).notNull(),
      // 1, 2 or 3.
      marks: smallint("marks").notNull(),
      // Battles on the vehicle at the first snapshot carrying this level: an
      // upper bound on what the mark took, never an estimate. Marks are read
      // now and then, so the mark landed somewhere after the read before.
      markedBy: integer("marked_by").notNull(),
      // Whether an earlier snapshot showed fewer marks, i.e. we saw the mark
      // land. False means it was already there the first time we read the
      // vehicle, so `markedBy` is when we started looking.
      markObserved: boolean("mark_observed").notNull(),
      recordedAt: timestamp("recorded_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
    },
    (t) => [
      primaryKey({ columns: [t.tankId, t.accountId, t.marks] }),
      index(`${region}_tank_mark_holders_rank_idx`).on(
        t.tankId,
        t.marks,
        t.markedBy,
      ),
      // What a rebuild of one account's rows reads by (migration 0170).
      index(`${region}_tank_mark_holders_account_idx`).on(t.accountId),
    ],
  );
}

export type TankMarkHoldersTable = ReturnType<typeof makeTankMarkHoldersTable>;

export const tankMarkHoldersByRegion: Record<Region, TankMarkHoldersTable> = {
  [Region.EU]: makeTankMarkHoldersTable(Region.EU),
  [Region.NA]: makeTankMarkHoldersTable(Region.NA),
  [Region.ASIA]: makeTankMarkHoldersTable(Region.ASIA),
  [Region.CN]: makeTankMarkHoldersTable(Region.CN),
  [Region.RU]: makeTankMarkHoldersTable(Region.RU),
};
