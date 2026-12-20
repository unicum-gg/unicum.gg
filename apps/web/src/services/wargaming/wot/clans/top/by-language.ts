import { sql } from "drizzle-orm";
import {
  type ClanRankBadge,
  type RatingMetric,
  clanMembersByRegion,
  clanMonthRatingsByRegion,
  clanRatingsByRegion,
  playersByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { type Region } from "@unicum.gg/wargaming";
import {
  CLAN_MONTH_MIN_ACTIVE,
  TopClansPeriod,
  VALID_METRIC_COLUMNS,
} from "@unicum.gg/core/wargaming/wot/clans/top";
import {
  recentBattlesSql,
  recentRatingSql,
} from "@unicum.gg/core/players/recent-rating";

export type TopClanByLanguageResult = {
  clan_id: number;
  tag: string;
  name: string;
  color: string;
  emblem: string | null;
  languages: string[];
  members_count: number;
  rated_members_count: number;
  avg_value: number;
  /** Battle-weighted mean lifetime win rate (0..1) of the roster. */
  winrate: number | null;
  /**
   * The roster's rating over the last 30 days, beside the lifetime `avg_value`
   * the board ranks on: the members who played inside the window, weighted by
   * the battles each fought there, so a clan's career and the form it is in
   * today read side by side, as on the players board. WNX on a PR or WTR
   * board, which have no 30-day figure. Null when no member played inside it.
   */
  wnx_30d?: number | null;
  /** The members' battles behind `wnx_30d`. */
  battles_30d?: number | null;
  /** Podium positions, attached by the route (see `TopClanResult`). */
  badges?: ClanRankBadge[];
  /** Tournament honours, attached at the API boundary like the badges above.
   * Absent when the clan has never won one. */
  tournament_wins?: number;
  tournament_featured_wins?: number;
  tournament_best_title?: string | null;
};

/** A board and when the hourly cron last rewrote `*_clan_ratings`. */
export type TopClansByLanguage = {
  results: TopClanByLanguageResult[];
  computedAt: Date | null;
};

// Higher floor on the global leaderboard so the headline list reads as
// elite-only, but languages with a small footprint (Albanian, Tajik, etc.)
// would never produce a leaderboard at 50, so we drop to 25 once a
// language filter is applied. Matches the threshold used by
// `getAvailableLanguages` so the chip count and the filtered page agree.
const MIN_MEMBERS_GLOBAL = 50;
const MIN_MEMBERS_BY_LANGUAGE = 25;

/** The roster a clan needs to be on the board, the language boards asking less. */
export function clanBoardMinMembers(language: string | null) {
  return language ? MIN_MEMBERS_BY_LANGUAGE : MIN_MEMBERS_GLOBAL;
}

/**
 * Strict mode: clan declared ONLY this language (`languages = ['de']`), not
 * `['de', 'en']`. Nothing when no language filter is set.
 */
export function languageClause(language: string | null, strict: boolean) {
  return language
    ? strict
      ? sql`AND languages = ARRAY[${language}]::text[]`
      : sql`AND ${language} = ANY(languages)`
    : sql``;
}

/**
 * The 30-day board, read from `*_clan_month_ratings` under the same language
 * filter and roster floors as the lifetime one, plus the active-member floor
 * the window needs. Its figure IS the 30-day one, so no 30-day column rides
 * beside it, and its win rate is the window's.
 */
async function getMonthBoard(
  region: Region,
  metric: string,
  langClause: ReturnType<typeof languageClause>,
  minMembers: number,
  limit: number,
  clanClause: ReturnType<typeof languageClause> = sql``,
): Promise<TopClansByLanguage> {
  const table = clanMonthRatingsByRegion[region];
  const rows = (await db.execute(sql`
    SELECT
      clan_id, tag, name, color, emblem, languages, members_count,
      rated_members_count, avg_value, winrate, battles, computed_at
    FROM ${table}
    WHERE metric = ${metric}
      AND members_count >= ${minMembers}
      AND tracked_members_count >= ${minMembers}
      AND rated_members_count >= ${CLAN_MONTH_MIN_ACTIVE}
      ${langClause}
      ${clanClause}
    ORDER BY avg_value DESC NULLS LAST
    LIMIT ${limit}
  `)) as unknown as Array<{
    clan_id: string | number;
    tag: string;
    name: string;
    color: string;
    emblem: string | null;
    languages: string[] | null;
    members_count: number;
    rated_members_count: number;
    avg_value: number | string;
    winrate: number | null;
    battles: number;
    computed_at: Date | string;
  }>;
  return {
    results: rows.map((r) => ({
      clan_id: Number(r.clan_id),
      tag: r.tag,
      name: r.name,
      color: r.color,
      emblem: r.emblem,
      languages: r.languages ?? [],
      members_count: r.members_count,
      rated_members_count: r.rated_members_count,
      avg_value: Number(r.avg_value),
      winrate: r.winrate,
      battles_30d: r.battles,
    })),
    computedAt: rows[0] ? new Date(rows[0].computed_at) : null,
  };
}

/**
 * Region-scoped top clans, optionally filtered by language code. Reads the
 * materialized `clan_ratings` table (refreshed hourly by the top-clans cron
 * from the clan_members x players battle-weighted aggregate) as a cheap indexed
 * scan — ordered by `avg_value` on the `(metric, avg_value DESC)` index and
 * filtered on `languages`. No per-request aggregation and no cache: the ~8s
 * scan is paid once in the background, every language slice is served from the
 * same table. `strict` requires the clan to declare ONLY that single language;
 * ignored when `language` is null.
 */
export async function getTopClansByLanguage(
  region: Region,
  metric: string,
  language: string | null,
  limit: number,
  strict: boolean = false,
  period: TopClansPeriod = TopClansPeriod.Overall,
  /** One clan's row, if it is on this board (`getTopClanPosition`). */
  clanId?: number,
): Promise<TopClansByLanguage> {
  if (!VALID_METRIC_COLUMNS[metric]) {
    throw new Error(`top-clans by-language: unknown metric ${metric}`);
  }
  const langClause = languageClause(language, strict);
  const minMembers = clanBoardMinMembers(language);
  const clanClause = clanId == null ? sql`` : sql`AND clan_id = ${clanId}`;
  if (period === TopClansPeriod.Month) {
    return getMonthBoard(region, metric, langClause, minMembers, limit, clanClause);
  }
  const table = clanRatingsByRegion[region];
  // The 30-day figure is not materialized, so the top N are joined back to
  // their rosters: one primary-key range per clan, as the players board joins
  // its top N back to `*_players`.
  const members = clanMembersByRegion[region];
  const players = playersByRegion[region];
  const recent = recentRatingSql(metric as RatingMetric, "p");
  const recentBattles = recentBattlesSql("p");
  const rows = (await db.execute(sql`
    SELECT
      r.clan_id, r.tag, r.name, r.color, r.emblem, r.languages,
      r.members_count, r.rated_members_count, r.avg_value, r.winrate, r.computed_at,
      f.recent, f.recent_battles
    FROM (
      SELECT
        clan_id, tag, name, color, emblem, languages,
        members_count, rated_members_count, avg_value, winrate, computed_at
      FROM ${table}
      WHERE metric = ${metric}
        AND members_count >= ${minMembers}
        AND rated_members_count >= ${minMembers}
        ${langClause}
        ${clanClause}
      ORDER BY avg_value DESC NULLS LAST
      LIMIT ${limit}
    ) r
    LEFT JOIN LATERAL (
      SELECT
        (SUM(${recent}::float8 * ${recentBattles}) FILTER (WHERE ${recent} IS NOT NULL AND ${recentBattles} > 0)
          / NULLIF(SUM(${recentBattles}) FILTER (WHERE ${recent} IS NOT NULL AND ${recentBattles} > 0), 0))::float8 AS recent,
        (SUM(${recentBattles}) FILTER (WHERE ${recent} IS NOT NULL AND ${recentBattles} > 0))::int AS recent_battles
      FROM ${members} cm
      INNER JOIN ${players} p ON p.account_id = cm.account_id AND p.soft_deleted_at IS NULL
      WHERE cm.clan_id = r.clan_id
    ) f ON true
    ORDER BY r.avg_value DESC NULLS LAST
  `)) as unknown as Array<{
    clan_id: string | number;
    tag: string;
    name: string;
    color: string;
    emblem: string | null;
    languages: string[] | null;
    members_count: number;
    rated_members_count: number;
    avg_value: number | string;
    winrate: number | null;
    computed_at: Date | string;
    recent: number | string | null;
    recent_battles: number | null;
  }>;
  const results = rows.map((r) => ({
    clan_id: Number(r.clan_id),
    tag: r.tag,
    name: r.name,
    color: r.color,
    emblem: r.emblem,
    languages: r.languages ?? [],
    members_count: r.members_count,
    rated_members_count: r.rated_members_count,
    avg_value: Number(r.avg_value),
    winrate: r.winrate,
    wnx_30d: r.recent == null ? null : Number(r.recent),
    battles_30d: r.recent_battles,
  }));
  // One cron pass rewrites the table in one transaction: the rows share it.
  return {
    results,
    computedAt: rows[0] ? new Date(rows[0].computed_at) : null,
  };
}
