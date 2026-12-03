import { sql } from "drizzle-orm";
import {
  RATING_METRICS,
  RatingMetric,
  type ClanMonthRatingsTable,
  clanMembersByRegion,
  clanMonthRatingsByRegion,
  clansByRegion,
  playersByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { type Region } from "@unicum.gg/wargaming";

/**
 * Battles inside the window a member needs to count towards their clan's
 * 30-day figure. Low-activity members barely move a battle-weighted mean
 * anyway, and the floor is the player board's own 30-day one.
 */
export const CLAN_MONTH_MEMBER_FLOOR = 100;

/**
 * Active members a clan needs to be ranked over the window. Without it a clan
 * with one hyperactive unicum tops the board on a single player's mean: the
 * figure is only over whoever played, so it has to be over enough of them to
 * describe the clan.
 */
export const CLAN_MONTH_MIN_ACTIVE = 15;

/**
 * Tracked members (any battle on record) a clan needs to be materialised: the
 * language boards' floor, the lowest any board applies. The global board reads
 * this table at 50, as the lifetime one does.
 */
const MIN_TRACKED = 25;

const INSERT_CHUNK = 2000;

/** A member's figure over the window, per metric: the window's own for a WN
 * rating, the current one for PR and WTR, which have no value over a window. */
const WINDOW_COLUMN: Record<RatingMetric, string> = {
  [RatingMetric.Wn7]: "wn7_30d",
  [RatingMetric.Wn8]: "wn8_30d",
  [RatingMetric.Wnx]: "wnx_30d",
  [RatingMetric.Pr]: "pr",
  [RatingMetric.Wtr]: "wtr",
};

type MonthRow = {
  clan_id: string | number;
  tracked: number;
  battles: number | null;
  winrate: number | null;
  tag: string;
  name: string;
  color: string;
  emblem: string | null;
  languages: string[] | null;
  members_count: number;
} & Record<`${RatingMetric}_rated`, number> &
  Record<`${RatingMetric}_avg`, number | null>;

/**
 * Rewrite a region's `*_clan_month_ratings` from one aggregate of the members'
 * stored 30-day figures (~3.4s on EU, measured 2026-12-04).
 *
 * The window columns on `*_players` are only rewritten when an account moves,
 * so an account idle for a month still carries the window of its last battle:
 * `last_battle_at` is what keeps it out, as in `computePlayerPeriodRatings`.
 */
export async function recomputeClanMonthRatings(region: Region): Promise<number> {
  const players = playersByRegion[region];
  const clanMembers = clanMembersByRegion[region];
  const clans = clansByRegion[region];
  const table: ClanMonthRatingsTable = clanMonthRatingsByRegion[region];

  const active = sql.raw(
    `p.battles_30d >= ${CLAN_MONTH_MEMBER_FLOOR} AND p.last_battle_at >= now() - interval '30 days'`,
  );
  const perMetric = sql.join(
    RATING_METRICS.map((m) => {
      const col = sql.raw(`p."${WINDOW_COLUMN[m]}"`);
      const rated = sql`${col} IS NOT NULL AND ${active}`;
      return sql`COUNT(*) FILTER (WHERE ${rated})::int AS ${sql.raw(`${m}_rated`)},
        (SUM(${col}::float8 * p.battles_30d) FILTER (WHERE ${rated})
          / NULLIF(SUM(p.battles_30d) FILTER (WHERE ${rated}), 0))::float8 AS ${sql.raw(`${m}_avg`)}`;
    }),
    sql`, `,
  );
  const selectMetrics = sql.join(
    RATING_METRICS.map((m) => sql.raw(`a.${m}_rated, a.${m}_avg`)),
    sql`, `,
  );

  const rows = (await db.execute(sql`
    WITH agg AS (
      SELECT
        cm.clan_id,
        COUNT(*) FILTER (WHERE cm.overall_battles > 0)::int AS tracked,
        SUM(p.battles_30d) FILTER (WHERE ${active})::int AS battles,
        (SUM(p.wins_30d) FILTER (WHERE ${active})::float8
          / NULLIF(SUM(p.battles_30d) FILTER (WHERE ${active}), 0))::float8 AS winrate,
        ${perMetric}
      FROM ${clanMembers} cm
      INNER JOIN ${players} p ON p.account_id = cm.account_id
      GROUP BY cm.clan_id
      HAVING COUNT(*) FILTER (WHERE cm.overall_battles > 0) >= ${MIN_TRACKED}
    )
    SELECT
      a.clan_id, a.tracked, a.battles, a.winrate, ${selectMetrics},
      c.tag, c.name, c.color, c.emblem, c.languages, c.members_count
    FROM agg a
    INNER JOIN ${clans} c ON c.id = a.clan_id
    WHERE c.is_disbanded = false
  `)) as unknown as MonthRow[];

  const values: ClanMonthRatingsTable["$inferInsert"][] = [];
  for (const r of rows) {
    for (const metric of RATING_METRICS) {
      const rated = r[`${metric}_rated`];
      const value = r[`${metric}_avg`];
      if (value == null || rated < CLAN_MONTH_MIN_ACTIVE) continue;
      values.push({
        metric,
        clanId: Number(r.clan_id),
        tag: r.tag,
        name: r.name,
        color: r.color,
        emblem: r.emblem,
        languages: r.languages ?? [],
        membersCount: r.members_count,
        trackedMembersCount: r.tracked,
        ratedMembersCount: rated,
        avgValue: value.toString(),
        battles: r.battles ?? 0,
        winrate: r.winrate,
      });
    }
  }

  await db.transaction(async (tx) => {
    await tx.delete(table);
    for (let i = 0; i < values.length; i += INSERT_CHUNK) {
      await tx.insert(table).values(values.slice(i, i + INSERT_CHUNK));
    }
  });
  return values.length;
}

export type ClanMonthCandidate = {
  clan_id: number;
  rated: number;
  avg: number;
};

/** The best clans over the window on one metric, at the global board's floor:
 * what the home page's 30-day board enriches and stores. */
export async function readClanMonthCandidates(
  region: Region,
  metric: RatingMetric,
  minTracked: number,
  limit: number,
): Promise<ClanMonthCandidate[]> {
  const table = clanMonthRatingsByRegion[region];
  const rows = (await db.execute(sql`
    SELECT clan_id, rated_members_count, avg_value
    FROM ${table}
    WHERE metric = ${metric} AND tracked_members_count >= ${minTracked}
    ORDER BY avg_value DESC
    LIMIT ${limit}
  `)) as unknown as Array<{
    clan_id: string | number;
    rated_members_count: number;
    avg_value: string | number;
  }>;
  return rows.map((r) => ({
    clan_id: Number(r.clan_id),
    rated: r.rated_members_count,
    avg: Number(r.avg_value),
  }));
}
