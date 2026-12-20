import { sql } from "drizzle-orm";
import {
  clanMonthRatingsByRegion,
  clanRatingsByRegion,
  playersByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import {
  CLAN_MONTH_MIN_ACTIVE,
  TopClansPeriod,
} from "@unicum.gg/core/wargaming/wot/clans/top";
import type { Region } from "@unicum.gg/wargaming";
import {
  clanBoardMinMembers,
  getTopClansByLanguage,
  languageClause,
  type TopClanByLanguageResult,
} from "@/services/wargaming/wot/clans/top/by-language";

/** One clan's place on the clan board, for the row it floats at its foot. */
export type TopClanPosition = {
  /** The clan as a board row, null when it is not on this board. */
  row: TopClanByLanguageResult | null;
  /** 1-based, ties sharing a place. */
  rank: number | null;
  /** Clans the board ranks in all, the "of N". */
  ranked: number;
};

/** The clan an account plays in, from our own players row. */
export async function readPlayerClanId(
  region: Region,
  accountId: number,
): Promise<number | null> {
  const players = playersByRegion[region];
  const [row] = (await db.execute(sql`
    SELECT clan_id FROM ${players}
    WHERE account_id = ${accountId} AND soft_deleted_at IS NULL
  `)) as unknown as Array<{ clan_id: number | string | null }>;
  return row?.clan_id == null ? null : Number(row.clan_id);
}

/**
 * Where one clan stands on the clan board, read on the board's own terms: its
 * row comes from the very query the board runs (`getTopClansByLanguage`,
 * narrowed to the clan), and the rank counts the clans the same predicates
 * admit with a higher figure. Both tables are the hourly materialized ones, a
 * few thousand rows per metric, so the counts need no cache.
 */
export async function getTopClanPosition(
  region: Region,
  metric: string,
  clanId: number,
  {
    period = TopClansPeriod.Overall,
    language = null,
    strict = false,
  }: { period?: TopClansPeriod; language?: string | null; strict?: boolean } = {},
): Promise<TopClanPosition> {
  const {
    results: [row],
  } = await getTopClansByLanguage(region, metric, language, 1, strict, period, clanId);
  const minMembers = clanBoardMinMembers(language);
  const lang = languageClause(language, strict);
  const month = period === TopClansPeriod.Month;
  const table = month ? clanMonthRatingsByRegion[region] : clanRatingsByRegion[region];
  const eligible = month
    ? sql`members_count >= ${minMembers} AND tracked_members_count >= ${minMembers}
        AND rated_members_count >= ${CLAN_MONTH_MIN_ACTIVE}`
    : sql`members_count >= ${minMembers} AND rated_members_count >= ${minMembers}`;
  const [counts] = (await db.execute(sql`
    SELECT
      COUNT(*) FILTER (WHERE avg_value IS NOT NULL)::int AS ranked,
      -- Against the stored value rather than the one read back, which went
      -- through a JS double and need not equal the column's own precision.
      COUNT(*) FILTER (WHERE avg_value > (
        SELECT avg_value FROM ${table} WHERE metric = ${metric} AND clan_id = ${clanId}
      ))::int AS above
    FROM ${table}
    WHERE metric = ${metric} AND ${eligible} ${lang}
  `)) as unknown as Array<{ ranked: number; above: number }>;
  const ranked = counts?.ranked ?? 0;
  return row
    ? { row, rank: (counts?.above ?? 0) + 1, ranked }
    : { row: null, rank: null, ranked };
}
