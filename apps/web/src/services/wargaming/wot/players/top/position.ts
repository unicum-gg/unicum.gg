import { sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { cachedInRedis } from "@unicum.gg/core/redis";
import {
  DEFAULT_TIER_FLOOR,
  RatingMetric,
  TOP_PLAYERS_MIN_BATTLES,
  type TierFloor,
  clansByRegion,
  playerPeriodRatingsByRegion,
  playerRatingsByRegion,
  playersByRegion,
} from "@unicum.gg/shared";
import { type Region } from "@unicum.gg/wargaming";
import {
  recentBattlesSql,
  recentRatingSql,
} from "@unicum.gg/core/players/recent-rating";
import { TopPlayersPeriod } from "@unicum.gg/core/wargaming/wot/players/top/period";
import {
  LIFETIME_BOARD_MIN_BATTLES,
  type TopPlayerByLanguageResult,
} from "@/services/wargaming/wot/players/top/by-language";

/**
 * Where one account stands on a player board, for the row the board floats at
 * its foot. Ranked on each board's own terms, so the rank printed here is the
 * rank the account would be read at had the board gone that deep: the lifetime
 * board's floor, column and order (`getTopPlayersGlobal`), or a recent window's
 * pool at its tier floor (`getPeriodBoard`).
 */
export type TopPlayerPosition = {
  /** The account as a board row, null when we hold no row for it. */
  row: TopPlayerByLanguageResult | null;
  /** 1-based, ties sharing a place. Null while the account is below the floor. */
  rank: number | null;
  /** Accounts the board ranks in all, the "of N". */
  ranked: number;
  /**
   * The battle floor an account must clear to be ranked: career battles on the
   * lifetime board, battles at or above the tier floor on a recent window.
   */
  minBattles: number;
};

/**
 * The rank only depends on the value, so it is cached on the VALUE rather than
 * the account: every account at 2,412 WN8 shares one count, and an account
 * whose figure moved asks a fresh question rather than reading a stale answer.
 * Ten minutes, against a column the snapshot path rewrites all day: the count
 * is a sequential scan of the region's players (~1 s warm, ~3 s cold on EU,
 * measured), since no rating column carries an index, and the board above it
 * is not more precise than that either.
 */
const RANK_TTL_S = 600;
/** The population moves by a handful an hour; an hour is plenty. */
const RANKED_TTL_S = 3600;

const COLUMNS: Record<RatingMetric, string> = {
  [RatingMetric.Wn7]: "wn7",
  [RatingMetric.Wn8]: "wn8",
  [RatingMetric.Wnx]: "wnx",
  [RatingMetric.Pr]: "pr",
  [RatingMetric.Wtr]: "wtr",
};

async function countAbove(region: Region, metric: RatingMetric, value: number) {
  const players = playersByRegion[region];
  const col = sql.raw(`p."${COLUMNS[metric]}"`);
  const rows = (await db.execute(sql`
    SELECT COUNT(*)::int AS n FROM ${players} p
    WHERE ${col} > ${value}
      AND p.battles >= ${LIFETIME_BOARD_MIN_BATTLES}
      AND p.soft_deleted_at IS NULL
  `)) as unknown as Array<{ n: number }>;
  return rows[0]?.n ?? 0;
}

async function countRanked(region: Region, metric: RatingMetric) {
  const players = playersByRegion[region];
  const col = sql.raw(`p."${COLUMNS[metric]}"`);
  const rows = (await db.execute(sql`
    SELECT COUNT(*)::int AS n FROM ${players} p
    WHERE ${col} IS NOT NULL
      AND p.battles >= ${LIFETIME_BOARD_MIN_BATTLES}
      AND p.soft_deleted_at IS NULL
  `)) as unknown as Array<{ n: number }>;
  return rows[0]?.n ?? 0;
}

/**
 * A recent window's place, read off the pool the window's board is read from.
 * That pool is the hourly materialized one, so it ranks exactly the rows the
 * board shows. It is indexed on each metric, but rewritten every hour, so even
 * an index-only count visits the heap: 2.6 s to count the 153,000 rows of EU's
 * 24-hour window, measured. Both counts are therefore cached like the lifetime
 * board's, on the same terms. An account under the window's floor has no row in it,
 * and the window's own figures for it are not kept anywhere, so it comes back
 * with no row: the floor is what there is to say.
 */
async function getPeriodPosition(
  region: Region,
  metric: RatingMetric,
  accountId: number,
  period: Exclude<TopPlayersPeriod, TopPlayersPeriod.Overall>,
  minTier: TierFloor,
  language: string | null,
  strict: boolean,
): Promise<TopPlayerPosition> {
  const table = playerPeriodRatingsByRegion[region];
  const col = sql.raw(`"${COLUMNS[metric]}"`);
  const lang = languageClause(language, strict);
  const [found] = (await db.execute(sql`
    SELECT account_id, nickname, clan_tag, clan_color, battles, wins, languages,
      ${col} AS value
    FROM ${table}
    WHERE period = ${period} AND min_tier = ${minTier} AND account_id = ${accountId}
      ${lang}
  `)) as unknown as Array<{
    account_id: number | string;
    nickname: string;
    clan_tag: string | null;
    clan_color: string | null;
    battles: number;
    wins: number | null;
    languages: string[] | null;
    value: number | string | null;
  }>;
  const scope = `${region}:${period}:${minTier}:${metric}:${languageScope(language, strict)}`;
  const ranked = await cachedInRedis(`top-players:ranked:${scope}`, RANK_TTL_S, async () => {
    const [r] = (await db.execute(sql`
      SELECT COUNT(*)::int AS n FROM ${table}
      WHERE period = ${period} AND min_tier = ${minTier} AND ${col} IS NOT NULL
        ${lang}
    `)) as unknown as Array<{ n: number }>;
    return r?.n ?? 0;
  });
  const base = { ranked, minBattles: TOP_PLAYERS_MIN_BATTLES[period] };
  if (!found || found.value == null) return { ...base, row: null, rank: null };
  const value = Number(found.value);
  const above = await cachedInRedis(
    `top-players:rank:${scope}:${value}`,
    RANK_TTL_S,
    async () => {
      const [r] = (await db.execute(sql`
        SELECT COUNT(*)::int AS n FROM ${table}
        WHERE period = ${period} AND min_tier = ${minTier} AND ${col} > ${value}
          ${lang}
      `)) as unknown as Array<{ n: number }>;
      return r?.n ?? 0;
    },
  );
  return {
    ...base,
    row: {
      account_id: Number(found.account_id),
      nickname: found.nickname,
      clan_tag: found.clan_tag,
      clan_color: found.clan_color,
      battles: found.battles,
      winrate:
        found.wins == null || found.battles === 0 ? null : found.wins / found.battles,
      wnx: value,
      languages: found.languages ?? [],
    },
    rank: above + 1,
  };
}

/**
 * The language filter as both language boards spell it: the inferred set holds
 * the language, or is exactly it when `strict`. Empty with no language.
 */
function languageClause(language: string | null, strict: boolean, alias?: string) {
  if (!language) return sql``;
  const col = sql.raw(alias ? `${alias}.languages` : "languages");
  return strict
    ? sql`AND ${col} = ARRAY[${language}]::text[]`
    : sql`AND ${col} @> ARRAY[${language}]::text[]`;
}

function languageScope(language: string | null, strict: boolean) {
  return language ? `${language}${strict ? "!" : ""}` : "all";
}

/**
 * The lifetime board narrowed to a language, read off `*_player_ratings`
 * exactly as `getTopPlayersByLanguage` reads it. That table holds every
 * account with the board's battle floor and a language, rebuilt hourly, and an
 * account outside it is not on the board at any depth. The count runs on the
 * GIN language index, so it is the language's own population that is read.
 */
async function getLanguagePosition(
  region: Region,
  metric: RatingMetric,
  accountId: number,
  language: string,
  strict: boolean,
): Promise<TopPlayerPosition> {
  const table = playerRatingsByRegion[region];
  const players = playersByRegion[region];
  const col = sql.raw(`r."${COLUMNS[metric]}"`);
  const lang = languageClause(language, strict, "r");
  const eligible = sql`${col} IS NOT NULL AND r.battles >= ${LIFETIME_BOARD_MIN_BATTLES} ${lang}`;
  const [found] = (await db.execute(sql`
    SELECT r.account_id, r.nickname, r.battles, r.winrate, r.clan_tag, r.clan_color,
      r.languages, ${col} AS value,
      ${recentRatingSql(metric, "p")} AS recent, ${recentBattlesSql("p")} AS recent_battles
    FROM ${table} r
    LEFT JOIN ${players} p ON p.account_id = r.account_id
    WHERE r.account_id = ${accountId} AND ${eligible}
  `)) as unknown as Array<{
    account_id: number | string;
    nickname: string;
    battles: number;
    winrate: number | null;
    clan_tag: string | null;
    clan_color: string | null;
    languages: string[] | null;
    value: number | string;
    recent: number | string | null;
    recent_battles: number | null;
  }>;
  const [counts] = (await db.execute(sql`
    SELECT COUNT(*)::int AS ranked,
      COUNT(*) FILTER (WHERE ${col} > ${found ? Number(found.value) : null})::int AS above
    FROM ${table} r
    WHERE ${eligible}
  `)) as unknown as Array<{ ranked: number; above: number }>;
  const base = { ranked: counts?.ranked ?? 0, minBattles: LIFETIME_BOARD_MIN_BATTLES };
  if (!found) return { ...base, row: null, rank: null };
  return {
    ...base,
    row: {
      account_id: Number(found.account_id),
      nickname: found.nickname,
      clan_tag: found.clan_tag,
      clan_color: found.clan_color,
      battles: found.battles,
      winrate: found.winrate,
      wnx: Number(found.value),
      wnx_30d: found.recent == null ? null : Number(found.recent),
      battles_30d: found.recent_battles,
      languages: found.languages ?? [],
    },
    rank: (counts?.above ?? 0) + 1,
  };
}

export async function getTopPlayerPosition(
  region: Region,
  metric: RatingMetric,
  accountId: number,
  {
    period = TopPlayersPeriod.Overall,
    minTier = DEFAULT_TIER_FLOOR,
    language = null,
    strict = false,
  }: {
    period?: TopPlayersPeriod;
    minTier?: TierFloor;
    /** Narrow to the board of players inferred to speak it, as the language landings do. */
    language?: string | null;
    strict?: boolean;
  } = {},
): Promise<TopPlayerPosition> {
  if (period !== TopPlayersPeriod.Overall) {
    return getPeriodPosition(region, metric, accountId, period, minTier, language, strict);
  }
  if (language) return getLanguagePosition(region, metric, accountId, language, strict);
  const players = playersByRegion[region];
  const clans = clansByRegion[region];
  const col = sql.raw(`p."${COLUMNS[metric]}"`);
  const [found] = (await db.execute(sql`
    SELECT
      p.account_id, p.nickname, p.battles, p.winrate, ${col} AS value,
      ${recentRatingSql(metric, "p")} AS recent, ${recentBattlesSql("p")} AS recent_battles,
      c.tag AS clan_tag, c.color AS clan_color
    FROM ${players} p
    LEFT JOIN ${clans} c ON c.id = p.clan_id
    WHERE p.account_id = ${accountId}
      AND p.soft_deleted_at IS NULL
  `)) as unknown as Array<{
    account_id: number | string;
    nickname: string;
    battles: number;
    winrate: number | null;
    value: number | string | null;
    recent: number | string | null;
    recent_battles: number | null;
    clan_tag: string | null;
    clan_color: string | null;
  }>;

  const ranked = await cachedInRedis(
    `top-players:ranked:${region}:${metric}`,
    RANKED_TTL_S,
    () => countRanked(region, metric),
  );
  const base = { ranked, minBattles: LIFETIME_BOARD_MIN_BATTLES };
  if (!found) return { ...base, row: null, rank: null };

  const value = found.value == null ? null : Number(found.value);
  const row: TopPlayerByLanguageResult = {
    account_id: Number(found.account_id),
    nickname: found.nickname,
    clan_tag: found.clan_tag,
    clan_color: found.clan_color,
    battles: found.battles,
    winrate: found.winrate,
    wnx: value ?? 0,
    wnx_30d: found.recent == null ? null : Number(found.recent),
    battles_30d: found.recent_battles,
    languages: [],
  };
  if (value == null || found.battles < LIFETIME_BOARD_MIN_BATTLES) {
    return { ...base, row, rank: null };
  }
  const above = await cachedInRedis(
    `top-players:rank:${region}:${metric}:${value}`,
    RANK_TTL_S,
    () => countAbove(region, metric, value),
  );
  return { ...base, row, rank: above + 1 };
}
