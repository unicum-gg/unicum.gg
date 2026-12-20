import { cachedInRedis } from "@unicum.gg/core/redis";
import type { Region } from "@unicum.gg/wargaming";
import { getOnslaughtLeaderboard, type OnslaughtRow } from "./onslaught";

/** Standings a season holds at most, far above what any season ranks. */
const WHOLE_BOARD = 60000;

/** How long one account's place is kept: the capture writes every five minutes. */
const POSITION_TTL_S = 300;

/** One account's place in a season's Onslaught standings. */
export type OnslaughtPosition = {
  /** The account as a standings row, null when it holds no place. */
  row: OnslaughtRow | null;
  /** Wargaming's own place, which the board prints. */
  rank: number | null;
  /** Players the season ranks, the "of N". */
  ranked: number;
  /** The season the place is in, so the board can tell it is its own. */
  seasonId: string | null;
  /** A place held this season and lost since, which the board keeps a tab for. */
  lost: { bestRank: number; lastRank: number } | null;
};

/**
 * Where one account stands in a season's Onslaught standings, for the row the
 * board floats at its foot. Nothing is counted: the place is Wargaming's own,
 * read off the standings exactly as the board reads them, so the floating row
 * and the board cannot disagree on a figure. That read is the board's own and
 * as heavy (the season's rates and description ride with it), so one account's
 * answer is held for as long as a capture takes to land.
 */
export async function getOnslaughtPosition(
  region: Region,
  accountId: number,
  eventId?: string,
): Promise<OnslaughtPosition> {
  return cachedInRedis(
    `onslaught-position:${region}:${eventId ?? "current"}:${accountId}`,
    POSITION_TTL_S,
    async () => {
      const board = await getOnslaughtLeaderboard(region, WHOLE_BOARD, eventId);
      const row = board.results.find((r) => r.account_id === accountId) ?? null;
      const dropout = row
        ? undefined
        : board.dropouts.find((d) => d.account_id === accountId);
      return {
        row,
        rank: row?.rank ?? null,
        ranked: board.aggregates.ranked,
        seasonId: board.season?.eventId ?? null,
        lost: dropout ? { bestRank: dropout.bestRank, lastRank: dropout.lastRank } : null,
      };
    },
  );
}
