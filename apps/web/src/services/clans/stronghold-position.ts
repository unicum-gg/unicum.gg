import { sql } from "drizzle-orm";
import {
  STRONGHOLD_MIN_BATTLES,
  strongholdRatingsByRegion,
  type StrongholdPeriod,
  type StrongholdSort,
  type StrongholdTier,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";
import {
  getStrongholdLeaderboard,
  sortValue,
  type StrongholdLeaderboardEntry,
} from "@/services/clans/stronghold-leaderboard";

/** One clan's place on a Stronghold board. */
export type StrongholdPosition = {
  row: StrongholdLeaderboardEntry | null;
  /** 1-based, ties sharing a place. */
  rank: number | null;
  /** Clans the board ranks in all, the "of N". */
  ranked: number;
};

/**
 * Where one clan stands on a Stronghold board (one tier, window and column),
 * read on the board's own terms: its row comes from the board's own query
 * narrowed to the clan, and the rank counts the clans the same floor admits
 * with a higher figure in the sorted column. The table is the hourly
 * materialized one, a few thousand rows per tier and window, so the counts are
 * cheap and uncached.
 */
export async function getStrongholdPosition(
  region: Region,
  clanId: number,
  tier: StrongholdTier,
  sort: StrongholdSort,
  period: StrongholdPeriod,
): Promise<StrongholdPosition> {
  const {
    results: [row],
  } = await getStrongholdLeaderboard(region, tier, sort, period, 1, clanId);
  const table = strongholdRatingsByRegion[region];
  const value = sortValue(sort);
  const board = sql`tier = ${tier} AND period = ${period} AND is_active
    AND battles >= ${STRONGHOLD_MIN_BATTLES[tier][period]}`;
  const [counts] = (await db.execute(sql`
    SELECT
      COUNT(*) FILTER (WHERE ${value} IS NOT NULL)::int AS ranked,
      COUNT(*) FILTER (WHERE ${value} > (
        SELECT ${value} FROM ${table} WHERE ${board} AND clan_id = ${clanId}
      ))::int AS above
    FROM ${table}
    WHERE ${board}
  `)) as unknown as Array<{ ranked: number; above: number }>;
  const ranked = counts?.ranked ?? 0;
  return row
    ? { row, rank: (counts?.above ?? 0) + 1, ranked }
    : { row: null, rank: null, ranked };
}
