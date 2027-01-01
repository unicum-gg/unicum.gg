import { sql, type SQL } from "drizzle-orm";
import {
  MARKS_MIN_BATTLES,
  playerMarksByRegion,
  playersByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";
import { bustPlayerDetailCache } from "./detail-cache";
import { writePlayerMarkCounts } from "./mark-counts";
import { patchLatestSnapshotMarks, recordMarkHolders } from "./mark-holders";
import { fetchPlayerMarkReadings, marksOf } from "./marks";

/**
 * How deep into each of the board's rankings the counts are kept current.
 *
 * The board publishes a thousand rows per sort (the total and one per tier), so
 * this is exactly what a reader can see, and nothing past it. Measured on EU on
 * 2026-10-21: the union of those rankings is 3,318 accounts, 1,893 of them had
 * played since their marks were last read, and about 900 play on any given day,
 * which is roughly one portal read every ninety seconds against a pool doing
 * one or two a second. The whole ranked population (70,000 accounts, 28,000
 * stale) would be a day of the portal for rows nobody pages down to.
 */
const BOARD_DEPTH = 1000;

/** How long an account whose read came back empty is left alone. The portal
 * answers nothing on a blip (`fetchPlayerMarkReadings` fails open), and an
 * account it keeps refusing would otherwise sit at the front of every pass. */
const RETRY_AFTER_MS = 6 * 60 * 60 * 1000;

const failedUntil = new Map<string, number>();

export type StaleMarkHolder = {
  accountId: number;
  playerId: number;
  nickname: string;
  battles: number;
};

/**
 * The accounts on the Marks of Excellence board whose counts are behind.
 *
 * "Behind" is Wargaming's own `last_battle_at` being newer than our last read
 * of the garage: a mark is scored on battles, so an account that has not played
 * since cannot have moved and is never read twice for nothing. That timestamp
 * is kept fresh by the snapshot pipeline's batched `account/info` check, so the
 * filter costs no Wargaming call at all.
 *
 * Ranked the way the board ranks (the same floor, the same predicates as
 * `getMarksBoard`), across the total AND every tier column, since each column
 * is a ranking a reader can open. Returned best rank first, so a backlog
 * repairs the first page before the tenth.
 */
export async function findStaleMarkHolders(
  region: Region,
  limit: number,
): Promise<StaleMarkHolder[]> {
  const marks = playerMarksByRegion[region];
  const players = playersByRegion[region];
  const rows = (await db.execute(sql`
    WITH eligible AS (
      SELECT
        ${marks.accountId} AS account_id,
        ${marks.marks3Total} AS total,
        ${marks.marks3ByTier} AS by_tier,
        ${marks.measuredAt} AS measured_at,
        p.id AS player_id,
        p.nickname,
        p.battles,
        p.last_battle_at
      FROM ${marks}
      INNER JOIN ${players} p ON p.account_id = ${marks.accountId}
      WHERE ${marks.marks3Total} > 0
        AND ${marks.battles} >= ${MARKS_MIN_BATTLES}
        AND p.soft_deleted_at IS NULL
    ),
    ranked AS (
      SELECT account_id, row_number() OVER (ORDER BY total DESC) AS rk
      FROM eligible
      UNION ALL
      SELECT account_id, rk FROM (
        SELECT e.account_id,
          row_number() OVER (
            PARTITION BY tier ORDER BY e.by_tier[tier] DESC, e.total DESC
          ) AS rk
        FROM eligible e, LATERAL generate_subscripts(e.by_tier, 1) AS tier
        WHERE e.by_tier[tier] > 0
      ) per_tier
    ),
    best AS (
      SELECT account_id, MIN(rk) AS rk
      FROM ranked
      WHERE rk <= ${BOARD_DEPTH}
      GROUP BY account_id
    )
    SELECT e.account_id, e.player_id, e.nickname, e.battles
    FROM best b
    INNER JOIN eligible e ON e.account_id = b.account_id
    WHERE e.last_battle_at > e.measured_at
    ORDER BY b.rk, e.measured_at
  `)) as unknown as Array<{
    account_id: number | string;
    player_id: number;
    nickname: string;
    battles: number;
  }>;

  const now = Date.now();
  const out: StaleMarkHolder[] = [];
  for (const r of rows) {
    const accountId = Number(r.account_id);
    if ((failedUntil.get(`${region}:${accountId}`) ?? 0) > now) continue;
    out.push({
      accountId,
      playerId: Number(r.player_id),
      nickname: r.nickname,
      battles: Number(r.battles),
    });
    if (out.length >= limit) break;
  }
  return out;
}

/** How recently an account must have played to be worth discovering. A mark is
 * scored on recent battles, so a garage idle for longer than this holds marks
 * nobody is earning, and the board is read for who holds them now. */
const DISCOVERY_ACTIVE_DAYS = 90;

/**
 * Accounts whose marks have never been read, most likely holders first.
 *
 * The board can only rank an account we have read, and outside the cron above
 * the only read is a page view, so the board was a list of whoever had been
 * looked up. That is invisible on EU and fatal on Asia, where the site has few
 * readers: measured on 2026-10-31, 9% of the Asia accounts with 20,000 battles
 * that played in the last 30 days had ever been read (EU 28%, NA 60%), and a
 * Chinese reader reported the board as incomplete. Re-running the backfill
 * cannot help, since it only folds marks some earlier read already stored (3 of
 * 300 sampled unread Asia accounts had any).
 *
 * Ranked by battles times WN8, because a three-mark gun takes both volume and
 * damage: of the Asia board's top thousand, 90% have over 14,500 battles and a
 * WN8 over 1,950. That ranking is the whole of the priority, and there is no
 * battle floor on top of it: the board's `MARKS_MIN_BATTLES` used to double as
 * one here, so a player under a thousand battles was never read at all, however
 * good (razboem, EU, 2027-01-01: 514 battles, a WN8 of 4,000 and a three-mark
 * Bélier we had never seen). A floor only changes who may be read, never how
 * much the pass spends, so it bought nothing but the blind spot. An account the
 * portal answers for gets a row, zero marks included (a garage with no gun from
 * tier V up is stored as zeros, see `foldPortalMarks`), so it is never a
 * candidate again; one it refuses waits out
 * `RETRY_AFTER_MS` like a board account. One scan of the players table a pass
 * (1.1s on EU, 0.24s on Asia).
 */
/**
 * Who counts as never-read, as one expression.
 *
 * Shared by the claim below and {@link countUnreadMarkCandidates}, because a
 * pass that reports "N left" off a second, separately written predicate is
 * reporting a different population than the one it is about to read, and the
 * two only have to drift by a clause for the figure to be quietly wrong.
 */
function unreadCandidateWhere(region: Region): SQL {
  const marks = playerMarksByRegion[region];
  const players = playersByRegion[region];
  return sql`${players.battles} > 0
      AND ${players.softDeletedAt} IS NULL
      AND ${players.lastBattleAt} > now() - make_interval(days => ${DISCOVERY_ACTIVE_DAYS})
      AND NOT EXISTS (
        SELECT 1 FROM ${marks} m WHERE m.account_id = ${players.accountId}
      )`;
}

/** How many accounts the claim below still has to offer, for a deliberate pass
 * to report how far through a realm it is. */
export async function countUnreadMarkCandidates(region: Region): Promise<number> {
  const players = playersByRegion[region];
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(players)
    .where(unreadCandidateWhere(region));
  return row?.n ?? 0;
}

export async function findUnreadMarkCandidates(
  region: Region,
  limit: number,
): Promise<StaleMarkHolder[]> {
  if (limit <= 0) return [];
  const players = playersByRegion[region];
  const now = Date.now();
  // Over-fetch by the accounts sitting out a retry, so a run of refusals at the
  // head of the ranking cannot starve the pass.
  const skipped = [...failedUntil.entries()].filter(
    ([key, until]) => until > now && key.startsWith(`${region}:`),
  ).length;
  const rows = (await db.execute(sql`
    SELECT ${players.accountId} AS account_id, ${players.id} AS player_id,
           ${players.nickname} AS nickname, ${players.battles} AS battles
    FROM ${players}
    WHERE ${unreadCandidateWhere(region)}
    ORDER BY ${players.battles}::float8 * COALESCE(${players.wn8}, 0) DESC
    LIMIT ${limit + skipped}
  `)) as unknown as Array<{
    account_id: number | string;
    player_id: number;
    nickname: string;
    battles: number;
  }>;

  const out: StaleMarkHolder[] = [];
  for (const r of rows) {
    const accountId = Number(r.account_id);
    if ((failedUntil.get(`${region}:${accountId}`) ?? 0) > now) continue;
    out.push({
      accountId,
      playerId: Number(r.player_id),
      nickname: r.nickname,
      battles: Number(r.battles),
    });
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Read one account's marks from the portal and store them everywhere they show.
 *
 * Not a player refresh, deliberately. The refresh path only reads marks when it
 * is the one to discover new battles, and the snapshot pipeline usually got
 * there first: it records the battles WITHOUT marks (carrying the old ones
 * forward), after which a refresh sees nothing new and skips the portal. That
 * is how an account three-marked four guns in a fortnight while its row was
 * refreshed daily. So this asks the portal directly, at one request per account
 * rather than the refresh's handful.
 *
 * Two writes, so the board and the profile cannot disagree: the counts the
 * board ranks, and each vehicle's newest snapshot, which is what the profile's
 * marks column and its tier matrix read. Returns whether the portal answered.
 */
export async function refreshPlayerMarks(
  region: Region,
  holder: StaleMarkHolder,
): Promise<boolean> {
  const readings = await fetchPlayerMarkReadings(region, holder.accountId);
  if (!readings) {
    failedUntil.set(`${region}:${holder.accountId}`, Date.now() + RETRY_AFTER_MS);
    return false;
  }
  await writePlayerMarkCounts(
    region,
    holder.accountId,
    marksOf(readings),
    holder.battles,
  );
  failedUntil.delete(`${region}:${holder.accountId}`);

  const patched = await patchLatestSnapshotMarks(region, holder, readings);
  if (patched > 0) bustPlayerDetailCache(region, holder.nickname);
  await recordMarkHolders(region, holder, readings);
  return true;
}
