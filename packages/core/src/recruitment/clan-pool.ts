import { sql } from "drizzle-orm";
import {
  CLAN_FINDER_MIN_ACTIVE,
  CLAN_MAX_MEMBERS,
  RECRUITMENT_ACTIVE_BATTLES_30D,
  clanMembersByRegion,
  clanRecruitmentByRegion,
  clansByRegion,
  playersByRegion,
  strongholdRatingsByRegion,
  type ClanRecruitmentTable,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";

const INSERT_CHUNK = 2000;

export type ClanProfileRow = {
  clan_id: string | number;
  tag: string;
  name: string;
  color: string;
  emblem: string | null;
  languages: string[] | null;
  members_count: number;
  active_members: number;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  pr: number | null;
  wtr: number | null;
  winrate: number | null;
  battles_30d: number | null;
  wn7_30d: number | null;
  wn8_30d: number | null;
  wnx_30d: number | null;
  stronghold_battles_30d: number | string | null;
  recruiting_policy: string | null;
  recruiting_min_winrate: number | null;
  recruiting_min_battles: number | null;
};

/**
 * The finder's description of clans from their active members: every eligible
 * clan, or one clan by id whatever its size (the clanless board describes the
 * clan the reader is recruiting for, which may well be full: a full clan still
 * makes room by letting its idlest member go).
 */
export async function readClanProfiles(
  region: Region,
  clanId?: number,
): Promise<ClanProfileRow[]> {
  const players = playersByRegion[region];
  const members = clanMembersByRegion[region];
  const clans = clansByRegion[region];
  const stronghold = strongholdRatingsByRegion[region];
  const one = clanId !== undefined;

  const median = (column: string) =>
    sql.raw(
      `percentile_cont(0.5) WITHIN GROUP (ORDER BY p."${column}")::float8`,
    );

  // A member whose last battle left the window keeps the figure of the window
  // they last played in, so it is left out rather than read as current.
  const recentMedian = (metric: string) =>
    sql.raw(
      `percentile_cont(0.5) WITHIN GROUP (ORDER BY CASE WHEN p.last_battle_at >= now() - interval '30 days' THEN p."${metric}_30d" END)::float8`,
    );

  return (await db.execute(sql`
    WITH active AS (
      SELECT
        cm.clan_id,
        COUNT(*)::int AS active_members,
        ${median("wn7")} AS wn7,
        ${median("wn8")} AS wn8,
        ${median("wnx")} AS wnx,
        ${median("pr")} AS pr,
        ${median("wtr")} AS wtr,
        ${median("winrate")} AS winrate,
        ${median("battles_30d")} AS battles_30d,
        ${recentMedian("wn7")} AS wn7_30d,
        ${recentMedian("wn8")} AS wn8_30d,
        ${recentMedian("wnx")} AS wnx_30d
      FROM ${members} cm
      INNER JOIN ${players} p ON p.account_id = cm.account_id
      WHERE p.battles_30d >= ${RECRUITMENT_ACTIVE_BATTLES_30D}
        AND p.soft_deleted_at IS NULL
        ${one ? sql`AND cm.clan_id = ${clanId}` : sql``}
      GROUP BY cm.clan_id
      ${one ? sql`` : sql`HAVING COUNT(*) >= ${CLAN_FINDER_MIN_ACTIVE}`}
    ),
    fort AS (
      SELECT clan_id, SUM(battles)::int AS battles
      FROM ${stronghold}
      WHERE period = '30d'
        ${one ? sql`AND clan_id = ${clanId}` : sql``}
      GROUP BY clan_id
    )
    SELECT
      a.*,
      c.tag, c.name, c.color, c.emblem, c.languages, c.members_count,
      c.recruiting_policy, c.recruiting_min_winrate, c.recruiting_min_battles,
      COALESCE(f.battles, 0) AS stronghold_battles_30d
    FROM active a
    INNER JOIN ${clans} c ON c.id = a.clan_id
    LEFT JOIN fort f ON f.clan_id = a.clan_id
    WHERE c.is_disbanded = false
      ${one ? sql`` : sql`AND c.members_count < ${CLAN_MAX_MEMBERS}`}
  `)) as unknown as ClanProfileRow[];
}

/**
 * Rebuild the region's clan finder pool: every clan with room for one more and
 * at least `CLAN_FINDER_MIN_ACTIVE` members who played in the last thirty days,
 * described by those members alone.
 *
 * One aggregate over `clan_members x players` (2.2s on EU, measured), the same
 * join the clan leaderboard's hourly pass already pays, and rides the same cron
 * right after the stronghold board it reads the thirty-day Stronghold battles
 * from, so both come from one hour.
 *
 * The roster is the one we last read from the portal, so a member who left an
 * hour ago still counts until the clan's next refresh. That lag is the clan
 * page's own and is not worth a second source.
 */
export async function recomputeClanRecruitment(region: Region): Promise<number> {
  const table = clanRecruitmentByRegion[region];
  const rows = await readClanProfiles(region);

  const computedAt = new Date();
  const values: ClanRecruitmentTable["$inferInsert"][] = rows.map((r) => ({
    clanId: Number(r.clan_id),
    tag: r.tag,
    name: r.name,
    color: r.color,
    emblem: r.emblem,
    languages: r.languages ?? [],
    membersCount: r.members_count,
    activeMembers: r.active_members,
    wn7: r.wn7,
    wn8: r.wn8,
    wnx: r.wnx,
    pr: r.pr,
    wtr: r.wtr,
    winrate: r.winrate,
    battles30d: r.battles_30d,
    wn730d: r.wn7_30d,
    wn830d: r.wn8_30d,
    wnx30d: r.wnx_30d,
    strongholdBattles30d: Number(r.stronghold_battles_30d ?? 0),
    recruitingPolicy: r.recruiting_policy,
    recruitingMinWinrate: r.recruiting_min_winrate,
    recruitingMinBattles: r.recruiting_min_battles,
    computedAt,
  }));

  await db.transaction(async (tx) => {
    await tx.delete(table);
    for (let i = 0; i < values.length; i += INSERT_CHUNK) {
      await tx.insert(table).values(values.slice(i, i + INSERT_CHUNK));
    }
  });
  return values.length;
}
