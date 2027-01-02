import { eq, sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { maneuversPlayersByRegion } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { perRegion } from "@unicum.gg/core/db/prepared";

/** Prepared per region: see `db/prepared`. Asked on every profile render, to
 * decide whether the mode row carries a Maneuvers tab at all. */
const editionCount = perRegion((region) => {
  const entries = maneuversPlayersByRegion[region];
  return db
    .select({ count: sql<number>`count(*)::int` })
    .from(entries)
    .where(eq(entries.accountId, sql.placeholder("accountId")))
    .prepare(`maneuvers_edition_count_${region}`);
});

/**
 * How many Maneuvers editions this account held a place on, for the player
 * page's mode row: an account the event never ranked has no tab. One row per
 * edition per account, read off `*_maneuvers_players_account_idx`.
 */
export async function countPlayerManeuversEditions(
  region: Region,
  accountId: number,
): Promise<number> {
  const [row] = await editionCount(region).execute({ accountId });
  return row?.count ?? 0;
}
