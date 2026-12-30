import { sql } from "drizzle-orm";
import {
  buildPlayerTankCounts,
  type PlayedTank,
  type PlayerTankCounts,
  playerTanksByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { getVehicleEncyclopedia } from "@unicum.gg/core/wargaming/wot/tanks/encyclopedia";
import type { Region } from "@unicum.gg/wargaming";

/**
 * The tier of each tank, from the region's catalogue (an in-memory cached
 * read), for `buildPlayerTankCounts`.
 */
export async function tankTierLookup(
  region: Region,
): Promise<(tankId: number) => number | null> {
  const encyclopedia = await getVehicleEncyclopedia(region);
  return (tankId) => encyclopedia[String(tankId)]?.tier ?? null;
}

/**
 * Store how many tanks an account has played, from the `tanks/stats` list the
 * snapshot path just fetched.
 *
 * An empty list is a fetch that answered nothing rather than an account with
 * no tanks, so it is left alone instead of zeroing a good row, the same rule
 * `writePlayerMarkCounts` follows for an empty portal answer.
 */
export async function writePlayerTankCounts(
  region: Region,
  accountId: number,
  tanks: Iterable<PlayedTank>,
  battles: number,
): Promise<PlayerTankCounts | null> {
  const counts = buildPlayerTankCounts(tanks, await tankTierLookup(region));
  if (counts.total === 0) return null;
  await writePlayerTankCountsBatch(region, [
    { accountId, counts, battles, measuredAt: new Date() },
  ]);
  return counts;
}

/** Store a batch of accounts' counts in one statement, for the backfill. */
export async function writePlayerTankCountsBatch(
  region: Region,
  rows: Array<{
    accountId: number;
    counts: PlayerTankCounts;
    battles: number;
    measuredAt: Date;
  }>,
): Promise<number> {
  if (rows.length === 0) return 0;
  const table = playerTanksByRegion[region];
  await db
    .insert(table)
    .values(
      rows.map(({ accountId, counts, battles, measuredAt }) => ({
        accountId,
        tanksByTier: counts.byTier,
        tanksTotal: counts.total,
        battles,
        measuredAt,
      })),
    )
    .onConflictDoUpdate({
      target: table.accountId,
      set: {
        tanksByTier: sql`excluded.tanks_by_tier`,
        tanksTotal: sql`excluded.tanks_total`,
        battles: sql`excluded.battles`,
        measuredAt: sql`excluded.measured_at`,
      },
    });
  return rows.length;
}
