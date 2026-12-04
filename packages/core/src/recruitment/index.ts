import { sql, type SQL } from "drizzle-orm";
import {
  CLAN_FINDER_LISTED_MIN_ACTIVE,
  CLAN_FINDER_MIN_ACTIVE,
  RatingMetric,
  WN_RATING_METRICS,
  isWnRatingMetric,
  type WnRatingMetric,
  clanRecruitmentByRegion,
  type DaysWithoutClan,
  parseRecruitingPolicy,
  type ClanRecruiting,
  clanlessPlayersByRegion,
  playersByRegion,
  type RecruitmentFit,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { resolveLanguages } from "@unicum.gg/core/languages";
import type { Region } from "@unicum.gg/wargaming";
import { readClanProfiles } from "./clan-pool";
import { recentRatingColumns } from "./clanless-pool";
import { fitColumns, readFit, textArray, type FitColumnsRow } from "./fit";

/** Every rating figure, keyed by metric, as both pools and both subjects carry
 * them. */
export type RatingFigures = Record<RatingMetric, number | null>;

/** The 30-day figures, WN ratings only: PR and WTR do not exist over a window. */
export type RecentRatingFigures = Record<WnRatingMetric, number | null>;

/** The side the reader named, described the way the score reads it. */
type Subject = {
  ratings: RatingFigures;
  /** Read before `ratings` by the score where both sides have one. */
  ratings30d: RecentRatingFigures;
  battles30d: number | null;
  languages: string[];
};

export type FinderPlayer = Subject & {
  accountId: number;
  nickname: string;
  clanId: number | null;
  battles: number | null;
  winrate: number | null;
};

export type FinderClan = Subject & {
  clanId: number;
  tag: string;
  name: string;
  color: string;
  emblem: string | null;
  membersCount: number;
  activeMembers: number;
  winrate: number | null;
  strongholdBattles30d: number;
  /** Null for a clan not refreshed since we started reading it. */
  recruiting: ClanRecruiting | null;
};

export type ClanlessPlayer = {
  accountId: number;
  nickname: string;
  battles: number;
  battles30d: number | null;
  winrate: number | null;
  ratings: RatingFigures;
  /** Null where the player's last battle is older than the window. */
  ratings30d: RecentRatingFigures;
  lastBattleAt: Date | null;
  languages: string[];
  lastClanTag: string | null;
  lastClanColor: string | null;
  lastClanLeftAt: Date | null;
  skirmishBattles: number;
  advancesBattles: number;
  clanWarsBattles: number;
};

export type Fitted<T> = T & { fit: RecruitmentFit | null };

const METRICS = Object.values(RatingMetric);

/** A metric's column, from the enum only, so nothing a caller typed is ever
 * spliced into SQL. */
function metricColumn(metric: RatingMetric): SQL {
  if (!METRICS.includes(metric)) throw new Error(`unknown metric ${metric}`);
  return sql.raw(`"${metric}"`);
}

function ratingsOf(row: Record<string, unknown>): RatingFigures {
  const out = {} as RatingFigures;
  for (const m of METRICS) {
    const v = row[m];
    out[m] = v == null ? null : Number(v);
  }
  return out;
}

function recentRatingsOf(row: Record<string, unknown>): RecentRatingFigures {
  const out = {} as RecentRatingFigures;
  for (const m of WN_RATING_METRICS) {
    const v = row[`${m}_30d`];
    out[m] = v == null ? null : Number(v);
  }
  return out;
}

/** The pool's three recruiting columns, or null when the policy is unknown. */
function recruitingOf(row: Record<string, unknown>): ClanRecruiting | null {
  const policy = parseRecruitingPolicy(row.recruiting_policy);
  if (!policy) return null;
  const num = (v: unknown) => (v == null ? null : Number(v));
  return {
    policy,
    minWinrate: num(row.recruiting_min_winrate),
    minBattles: num(row.recruiting_min_battles),
  };
}

const toDate = (v: unknown) => (v == null ? null : new Date(v as string));

/**
 * The signed-in account, from our own tables. Never Wargaming: the finder ranks
 * against a pool built from our tables, and every account that has logged in
 * has been read at least once.
 *
 * By account id only, taken from the session: the ranking is what logging in
 * gets you, so nothing lets a caller name somebody else.
 */
export async function readFinderPlayer(
  region: Region,
  accountId: number,
): Promise<FinderPlayer | null> {
  const players = playersByRegion[region];
  const rows = (await db.execute(sql`
    SELECT account_id, nickname, clan_id, battles, battles_30d, winrate,
      wn7, wn8, wnx, pr, wtr, ${recentRatingColumns}
    FROM ${players} p
    WHERE account_id = ${accountId}
      AND soft_deleted_at IS NULL
    LIMIT 1
  `)) as unknown as Record<string, unknown>[];
  const row = rows[0];
  if (!row) return null;
  const languages = await resolveLanguages(region, {
    players: [accountId],
    clans: [],
  });
  return {
    accountId,
    nickname: String(row.nickname),
    clanId: row.clan_id == null ? null : Number(row.clan_id),
    battles: row.battles == null ? null : Number(row.battles),
    battles30d: row.battles_30d == null ? null : Number(row.battles_30d),
    winrate: row.winrate == null ? null : Number(row.winrate),
    ratings: ratingsOf(row),
    ratings30d: recentRatingsOf(row),
    languages: languages.players[accountId]?.languages ?? [],
  };
}

/**
 * The signed-in player's own clan, described live from its active members
 * whatever its size: the pool only holds clans with room, and a full clan
 * recruiting is a clan about to let somebody go. Any member may read it, since
 * which players fit a clan is nothing its members need protecting from.
 */
export async function readFinderClan(
  region: Region,
  clanId: number,
): Promise<FinderClan | null> {
  const [row] = await readClanProfiles(region, clanId);
  if (!row) return null;
  return {
    clanId: Number(row.clan_id),
    tag: row.tag,
    name: row.name,
    color: row.color,
    emblem: row.emblem,
    membersCount: row.members_count,
    activeMembers: row.active_members,
    winrate: row.winrate,
    strongholdBattles30d: Number(row.stronghold_battles_30d ?? 0),
    recruiting: recruitingOf(row as unknown as Record<string, unknown>),
    ratings: ratingsOf(row as unknown as Record<string, unknown>),
    ratings30d: recentRatingsOf(row as unknown as Record<string, unknown>),
    battles30d: row.battles_30d,
    languages: row.languages ?? [],
  };
}

/**
 * The two levels the score compares: the 30-day ratings where both sides have
 * one, the career ones otherwise. A career figure is years of a player who has
 * often moved since, which is what made a clan whose active members play 3,650
 * WNX this month (2,650 career) read players of 2,650 career as perfect fits
 * while they played 3,000 to 3,900 this month. Over the pools the 30-day figure
 * runs a median 1.13 times the career one for players and 1.16 for clans, so
 * comparing one side's recent figure to the other's career would be skewed:
 * the pair is switched together or not at all. PR and WTR have no window.
 */
function levelPair(
  subject: Subject,
  metric: RatingMetric,
  table: SQL,
): [SQL, SQL] {
  const career = sql`${subject.ratings[metric] ?? 0}::float8`;
  const careerSide = sql`${table}.${metricColumn(metric)}`;
  const recent = isWnRatingMetric(metric) ? subject.ratings30d[metric] : null;
  if (recent == null) return [career, careerSide];
  const recentSide = sql`${table}.${sql.raw(`"${metric}_30d"`)}`;
  return [
    sql`(CASE WHEN ${recentSide} IS NOT NULL THEN ${recent}::float8 ELSE ${career} END)`,
    sql`COALESCE(${recentSide}, ${careerSide})`,
  ];
}

function fitFor(subject: Subject | null, metric: RatingMetric, side: {
  table: SQL;
  rhythm: SQL;
  languages: SQL;
}): SQL {
  if (!subject) {
    return sql`NULL::float8 AS fit_level, NULL::float8 AS fit_activity,
      NULL::float8 AS fit_language, NULL::int AS fit_score`;
  }
  return fitColumns({
    level: levelPair(subject, metric, side.table),
    rhythm: [sql`${subject.battles30d}::float8`, side.rhythm],
    languages: [textArray(subject.languages), side.languages],
  });
}

const languageFilter = (lang: string | null, column: SQL): SQL =>
  lang ? sql`AND ${lang} = ANY(${column})` : sql``;

/**
 * Clans for a player, best fit first, or with no player the clans with room
 * ranked by the median rating of their active members.
 */
export async function findClans(
  region: Region,
  {
    metric,
    lang,
    player,
    limit,
  }: {
    metric: RatingMetric;
    lang: string | null;
    player: FinderPlayer | null;
    limit: number;
  },
): Promise<{
  results: Fitted<FinderClan>[];
  total: number;
  computedAt: Date | null;
}> {
  const table = clanRecruitmentByRegion[region];
  const column = metricColumn(metric);
  const fit = fitFor(player, metric, {
    table: sql`t`,
    rhythm: sql`t.battles_30d`,
    languages: sql`t.languages`,
  });
  const floor = player ? CLAN_FINDER_MIN_ACTIVE : CLAN_FINDER_LISTED_MIN_ACTIVE;
  const order = player
    ? sql`fit_score DESC, t.active_members DESC`
    : sql`t.${column} DESC NULLS LAST, t.active_members DESC`;

  const rows = (await db.execute(sql`
    SELECT t.*, ${fit}, COUNT(*) OVER () AS total
    FROM ${table} t
    WHERE t.active_members >= ${floor}
      AND t.${column} IS NOT NULL
      ${player?.clanId ? sql`AND t.clan_id <> ${player.clanId}` : sql``}
      ${languageFilter(lang, sql`t.languages`)}
    ORDER BY ${order}
    LIMIT ${limit}
  `)) as unknown as (Record<string, unknown> & FitColumnsRow)[];

  const results = rows.map((r) => ({
    clanId: Number(r.clan_id),
    tag: String(r.tag),
    name: String(r.name),
    color: String(r.color),
    emblem: (r.emblem as string | null) ?? null,
    membersCount: Number(r.members_count),
    activeMembers: Number(r.active_members),
    winrate: r.winrate == null ? null : Number(r.winrate),
    strongholdBattles30d: Number(r.stronghold_battles_30d),
    recruiting: recruitingOf(r),
    ratings: ratingsOf(r),
    ratings30d: recentRatingsOf(r),
    battles30d: r.battles_30d == null ? null : Number(r.battles_30d),
    languages: (r.languages as string[] | null) ?? [],
    fit: readFit(r),
  }));
  // Every row carries the size of the whole filtered pool, counted before the
  // LIMIT, so the heading can say how many there are rather than how many came.
  const total = rows[0] ? Number(rows[0].total) : 0;
  return { results, total, computedAt: await computedAtOf(sql`${table}`) };
}

/**
 * The same day count the board's range column reads, floor((now - left) / 1 day),
 * bounded: at most `max` is "left more recently than max + 1 days ago" (a
 * player never in a clan has no such day), at least `min` is "left at least min
 * days ago" or never in a clan, who has been without one for ever.
 */
function daysWithoutClanFilter({ min, max }: DaysWithoutClan): SQL {
  const parts: SQL[] = [];
  if (max !== null) {
    parts.push(
      sql`AND t.last_clan_left_at > now() - make_interval(days => ${max + 1})`,
    );
  }
  if (min !== null) {
    parts.push(
      sql`AND (t.last_clan_left_at IS NULL OR t.last_clan_left_at <= now() - make_interval(days => ${min}))`,
    );
  }
  return sql.join(parts, sql` `);
}

/**
 * Clanless players for a clan, best fit first, or with no clan the clanless
 * players ranked by their rating.
 */
export async function findClanless(
  region: Region,
  {
    metric,
    lang,
    clan,
    limit,
    daysWithoutClan = { min: null, max: null },
  }: {
    metric: RatingMetric;
    lang: string | null;
    clan: FinderClan | null;
    limit: number;
    /** Bounds on the whole days since the player left their last clan. */
    daysWithoutClan?: DaysWithoutClan;
  },
): Promise<{
  results: Fitted<ClanlessPlayer>[];
  total: number;
  computedAt: Date | null;
}> {
  const table = clanlessPlayersByRegion[region];
  const column = metricColumn(metric);
  const fit = fitFor(clan, metric, {
    table: sql`t`,
    rhythm: sql`t.battles_30d`,
    languages: sql`t.languages`,
  });
  const order = clan
    ? sql`fit_score DESC, t.battles_30d DESC NULLS LAST`
    : sql`t.${column} DESC NULLS LAST, t.battles_30d DESC NULLS LAST`;

  const rows = (await db.execute(sql`
    SELECT t.*, ${fit}, COUNT(*) OVER () AS total
    FROM ${table} t
    WHERE t.${column} IS NOT NULL
      ${languageFilter(lang, sql`t.languages`)}
      ${daysWithoutClanFilter(daysWithoutClan)}
    ORDER BY ${order}
    LIMIT ${limit}
  `)) as unknown as (Record<string, unknown> & FitColumnsRow)[];

  const results = rows.map((r) => ({
    accountId: Number(r.account_id),
    nickname: String(r.nickname),
    battles: Number(r.battles),
    battles30d: r.battles_30d == null ? null : Number(r.battles_30d),
    winrate: r.winrate == null ? null : Number(r.winrate),
    ratings: ratingsOf(r),
    ratings30d: recentRatingsOf(r),
    lastBattleAt: toDate(r.last_battle_at),
    languages: (r.languages as string[] | null) ?? [],
    lastClanTag: (r.last_clan_tag as string | null) ?? null,
    lastClanColor: (r.last_clan_color as string | null) ?? null,
    lastClanLeftAt: toDate(r.last_clan_left_at),
    skirmishBattles: Number(r.skirmish_battles ?? 0),
    advancesBattles: Number(r.advances_battles ?? 0),
    clanWarsBattles: Number(r.clan_wars_battles ?? 0),
    fit: readFit(r),
  }));
  // Every row carries the size of the whole filtered pool, counted before the
  // LIMIT, so the heading can say how many there are rather than how many came.
  const total = rows[0] ? Number(rows[0].total) : 0;
  return { results, total, computedAt: await computedAtOf(sql`${table}`) };
}

/** Languages present in a pool, with how many rows declare each, for the
 * filter's chips. Counted over the pool the page lists, so a chip's count is
 * the number of rows it leads to. */
export async function recruitmentLanguages(
  region: Region,
  pool: "clans" | "players",
): Promise<{ code: string; total: number }[]> {
  const table =
    pool === "clans"
      ? clanRecruitmentByRegion[region]
      : clanlessPlayersByRegion[region];
  const floor =
    pool === "clans"
      ? sql`WHERE active_members >= ${CLAN_FINDER_LISTED_MIN_ACTIVE}`
      : sql``;
  const rows = (await db.execute(sql`
    SELECT lang AS code, COUNT(*)::int AS total
    FROM ${table}, unnest(languages) lang
    ${floor}
    GROUP BY lang
    ORDER BY total DESC
  `)) as unknown as { code: string; total: number }[];
  return rows.map((r) => ({ code: r.code, total: Number(r.total) }));
}

async function computedAtOf(table: SQL): Promise<Date | null> {
  const rows = (await db.execute(
    sql`SELECT computed_at FROM ${table} LIMIT 1`,
  )) as unknown as { computed_at: string | Date | null }[];
  return toDate(rows[0]?.computed_at ?? null);
}

export { recomputeClanRecruitment } from "./clan-pool";
export { recomputeClanlessPlayers } from "./clanless-pool";
