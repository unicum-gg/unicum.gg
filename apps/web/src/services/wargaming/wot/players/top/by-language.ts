import { sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { LIFETIME_BOARD_MIN_BATTLES, RatingMetric, clansByRegion, playerRatingsByRegion, playersByRegion, type PlayerBadgeFlags } from "@unicum.gg/shared";
import { type Region } from "@unicum.gg/wargaming";
import {
  recentBattlesSql,
  recentRatingSql,
} from "@unicum.gg/core/players/recent-rating";

export type TopPlayerByLanguageResult = {
  account_id: number;
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  battles: number;
  winrate: number | null;
  wnx: number;
  /**
   * The ranked metric over the last 30 days, printed beside the lifetime one,
   * null when the player has not played inside the window. Named after `wnx`
   * for the same reason `wnx` is: it carries whichever metric was asked for,
   * or WNX on a PR or WTR board, which have no 30-day figure.
   * Present on the lifetime boards only.
   */
  wnx_30d?: number | null;
  /** The ranked metric and its value, as `GET /{region}/players/top` names
   * them on the wire (core carries the value as `wnx` whatever the metric).
   * Absent until the route adds them. */
  metric?: RatingMetric;
  rating?: number | null;
  /** The battles behind `wnx_30d`. */
  battles_30d?: number | null;
  languages: string[];
} & PlayerBadgeFlags;

/**
 * A board and the instant its rows describe. For the materialized language
 * boards that is when the hourly cron rewrote the table; for the global board,
 * which ranks straight off `*_players`, it is the read itself.
 */
export type TopPlayersByLanguage = {
  results: TopPlayerByLanguageResult[];
  computedAt: Date | null;
  /**
   * How many rows this board holds, counted no deeper than the board's own
   * published depth, which is what a pager needs and all it needs. Counting the
   * whole qualifying population would be a scan of two million rows to print a
   * page count, and no reader can reach past the depth anyway, so the count
   * runs over a bounded subquery and stops there.
   */
  total: number;
};

// Lower than the global Overall leaderboard floor (20k) because the
// language-filtered pool is smaller — a 10k floor surfaces enough candidates
// per language for niche communities to produce a useful leaderboard. It is
// shared's now rather than declared here, because the partial indexes this
// board rides carry it in their predicate (see `LIFETIME_BOARD_MIN_BATTLES`);
// re-exported so the callers that import it from here still resolve.
export { LIFETIME_BOARD_MIN_BATTLES };
const MIN_BATTLES = LIFETIME_BOARD_MIN_BATTLES;

const VALID_METRIC_COLUMNS: Record<string, RatingMetric> = {
  wn7: RatingMetric.Wn7,
  wn8: RatingMetric.Wn8,
  wnx: RatingMetric.Wnx,
  pr: RatingMetric.Pr,
  wtr: RatingMetric.Wtr,
};

async function getTopPlayersGlobal(
  region: Region,
  col: RatingMetric,
  limit: number,
  offset: number,
  depth: number,
): Promise<TopPlayersByLanguage> {
  // No language filter: the top N by metric straight off the players table, no
  // inference needed. Mirrors the "All" tab.
  //
  // **`NULLS LAST` is what makes this an index scan rather than a scan of the
  // whole table**, and the comment here claimed it was "indexed, cheap" while it
  // was neither. Postgres reads a bare `DESC` as `DESC NULLS FIRST`, so an
  // ordering written that way cannot be served by a `DESC NULLS LAST` index and
  // the planner falls back to reading every row and sorting. Measured on
  // Europe's 2.56M rows, 2026-12-29, on a quiet database: 4,870ms as a
  // `Parallel Seq Scan` plus a top-N heapsort, against 4.7ms as an `Index Scan`
  // once the two orderings agree. It is also the right ordering on its own
  // terms: an account with no rating must never lead a ranking, which is what
  // `NULLS FIRST` would do the day the `IS NOT NULL` filter moved.
  //
  // The index is `<region>_players_<metric>_idx`, partial on this board's own
  // floor (`battles >= 10000 AND soft_deleted_at IS NULL`), which is why the
  // predicate below has to keep saying it literally for the planner to match.
  const players = playersByRegion[region];
  const clans = clansByRegion[region];
  const metricCol = sql.raw(`p."${col}"`);
  const rows = (await db.execute(sql`
    SELECT
      p.account_id, p.nickname, p.battles, p.winrate, ${metricCol} AS value,
      ${recentRatingSql(col, "p")} AS recent, ${recentBattlesSql("p")} AS recent_battles,
      c.tag AS clan_tag, c.color AS clan_color
    FROM ${players} p
    LEFT JOIN ${clans} c ON c.id = p.clan_id
    WHERE ${metricCol} IS NOT NULL
      AND p.battles >= ${MIN_BATTLES}
      AND p.soft_deleted_at IS NULL
    ORDER BY ${metricCol} DESC NULLS LAST
    LIMIT ${limit} OFFSET ${offset}
  `)) as unknown as Array<{
    account_id: number | string;
    nickname: string;
    battles: number;
    winrate: number | null;
    value: number | string;
    recent: number | string | null;
    recent_battles: number | null;
    clan_tag: string | null;
    clan_color: string | null;
  }>;
  const counted = (await db.execute(sql`
    SELECT COUNT(*)::int AS n FROM (
      SELECT 1 FROM ${players} p
      WHERE ${metricCol} IS NOT NULL
        AND p.battles >= ${MIN_BATTLES}
        AND p.soft_deleted_at IS NULL
      LIMIT ${depth}
    ) t
  `)) as unknown as Array<{ n: number }>;
  const results = rows.map((r) => ({
    account_id: Number(r.account_id),
    nickname: r.nickname,
    clan_tag: r.clan_tag,
    clan_color: r.clan_color,
    battles: r.battles,
    winrate: r.winrate,
    wnx: Number(r.value),
    wnx_30d: r.recent == null ? null : Number(r.recent),
    battles_30d: r.recent_battles,
    languages: [],
  }));
  return { results, computedAt: new Date(), total: counted[0]?.n ?? results.length };
}

/**
 * Region-scoped top players, optionally filtered by inferred language. With a
 * language filter this reads the materialized `player_ratings` table (every
 * account with the battle floor and a language, rebuilt hourly by the
 * top-players cron from `*_player_languages`), so the board is an indexed read
 * on the GIN `languages` index. `strict` requires the inferred set to be exactly {language}. Without
 * a language it ranks straight off the players table (already indexed + cheap).
 */
export async function getTopPlayersByLanguage(
  region: Region,
  metric: string,
  language: string | null,
  limit: number,
  strict: boolean = false,
  offset: number = 0,
  depth: number = limit + offset,
): Promise<TopPlayersByLanguage> {
  const col = VALID_METRIC_COLUMNS[metric];
  if (!col) {
    throw new Error(`top-players by-language: unknown metric ${metric}`);
  }
  if (!language) return getTopPlayersGlobal(region, col, limit, offset, depth);

  const table = playerRatingsByRegion[region];
  const players = playersByRegion[region];
  const metricCol = sql.raw(`r."${col}"`);
  // Strict mode: a player whose inferred set is exactly {language}.
  const langClause = strict
    ? sql`AND r.languages = ARRAY[${language}]::text[]`
    : sql`AND ${language} = ANY(r.languages)`;
  // The 30-day figure lives on the players row, not in the materialized
  // ratings, so the top N are joined back to it: N primary-key lookups.
  const rows = (await db.execute(sql`
    SELECT
      r.account_id, r.nickname, r.battles, r.winrate, ${metricCol} AS value,
      ${recentRatingSql(col, "p")} AS recent, ${recentBattlesSql("p")} AS recent_battles,
      r.clan_tag, r.clan_color, r.languages, r.computed_at
    FROM (
      SELECT * FROM ${table} r
      WHERE ${metricCol} IS NOT NULL
        AND r.battles >= ${MIN_BATTLES}
        ${langClause}
      ORDER BY ${metricCol} DESC NULLS LAST
      LIMIT ${limit} OFFSET ${offset}
    ) r
    LEFT JOIN ${players} p ON p.account_id = r.account_id
    ORDER BY ${metricCol} DESC NULLS LAST
  `)) as unknown as Array<{
    account_id: number | string;
    nickname: string;
    battles: number;
    winrate: number | null;
    value: number | string;
    recent: number | string | null;
    recent_battles: number | null;
    clan_tag: string | null;
    clan_color: string | null;
    languages: string[] | null;
    computed_at: Date | string;
  }>;
  const results = rows.map((r) => ({
    account_id: Number(r.account_id),
    nickname: r.nickname,
    clan_tag: r.clan_tag,
    clan_color: r.clan_color,
    battles: r.battles,
    winrate: r.winrate,
    wnx: Number(r.value),
    wnx_30d: r.recent == null ? null : Number(r.recent),
    battles_30d: r.recent_battles,
    languages: r.languages ?? [],
  }));
  const counted = (await db.execute(sql`
    SELECT COUNT(*)::int AS n FROM (
      SELECT 1 FROM ${table} r
      WHERE ${metricCol} IS NOT NULL
        AND r.battles >= ${MIN_BATTLES}
        ${langClause}
      LIMIT ${depth}
    ) t
  `)) as unknown as Array<{ n: number }>;
  // A pass only rewrites the rows that changed, so the board is as fresh as
  // the newest of them (one step down the computed_at index).
  const [stamp] = (await db.execute(sql`
    SELECT max(computed_at) AS at FROM ${table}
  `)) as unknown as Array<{ at: Date | string | null }>;
  return {
    results,
    computedAt: stamp?.at ? new Date(stamp.at) : null,
    total: counted[0]?.n ?? results.length,
  };
}

