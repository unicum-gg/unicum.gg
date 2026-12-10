import { MARKS_RELIABLE_SINCE, MIN_MARKS_TIER } from "@unicum.gg/shared";
import { pgClient } from "@unicum.gg/core/db";
import { wg } from "@unicum.gg/core/wargaming/client";
import type { Region } from "@unicum.gg/wargaming";

/**
 * Rebuild `*_tank_mark_holders` from what Wargaming says each player holds
 * today and what our snapshots say about when they got it.
 *
 * The table is written whenever a mark is read, but every mark read before it
 * existed is only in `*_tank_snapshots`, and those cannot be taken at their
 * word: before `MARKS_RELIABLE_SINCE` the marks column held battle counts as
 * often as marks, and `carryForwardMarks` then copied those values onto later
 * rows nothing distinguishes from readings. Asked on 2026-12-10, the portal
 * answered 0 for four of the five fastest BZ-72-1 "holders", one of them
 * resting on a July row. So **whether a mark is held comes from the public
 * API** (`wot/tanks/achievements`, whose `marksOnGun` is the gun's marks
 * today, one call per account for the whole garage, on the API budget rather
 * than the portal's one request a second), and **when it landed comes from the
 * snapshots**, with the live writer's definition (`markLandingSql`): the first
 * snapshot carrying the level among those taken from `MARKS_RELIABLE_SINCE`
 * and after the last drop below it, or with none, the newest row's battles as
 * an upper bound. It was seen landing when a reliable reading below came
 * first. A mark below tier V is a battle count in the wrong column
 * (`MIN_MARKS_TIER`), so the vehicles' tier is joined on.
 *
 * It walks every account whose marks were ever read (by the portal,
 * `*_player_marks`, or by the mod, `*_tank_loadouts`), which is every account
 * that can hold a known mark at all: about 950,000 on EU. **It replaces each
 * account's rows rather than adding to them**: a row the API does not confirm
 * is deleted. A row a live reading wrote with battles no snapshot carries
 * (`recordMarkHolders` dates a mark by the reading itself, which the snapshots
 * may never see) keeps its date while the API confirms the mark. An account
 * the API failed for is left as it was. Deliberate rather than a cron, like
 * the marks board's own backfill, and resumable the same way, by `--from`.
 */

/** Accounts per chunk: one API call each, so a chunk is about a minute. */
const CHUNK = 400;

/** API calls in flight: the region's rate limiter paces them, this caps it. */
const API_CONCURRENCY = 4;

export type MarkHoldersBackfillProgress = {
  /** The highest `players.id` this chunk covered, what `--from` resumes at. */
  cursor: number;
  examined: number;
  /** Holder rows inserted or rewritten (one per vehicle and level). */
  written: number;
  /** Holder rows the API does not confirm, deleted. */
  removed: number;
  /** Accounts the API did not answer for, left untouched. */
  skipped: number;
};

export type MarkHoldersBackfillOptions = {
  from?: number;
  limit?: number;
  onProgress?: (p: MarkHoldersBackfillProgress) => void;
};

type Account = { id: number; account_id: number };

/** Every gun this account carries a mark on today, per the public API. */
async function apiMarks(
  region: Region,
  accountId: number,
): Promise<Array<[number, number]>> {
  const rows = await wg.region(region).api.wot.tanks.achievements({ accountId });
  const out: Array<[number, number]> = [];
  for (const row of rows) {
    const marks = row.achievements?.marksOnGun ?? 0;
    if (marks > 0) out.push([row.tank_id, marks]);
  }
  return out;
}

/** The API's answer for each account, null where it failed. */
async function readChunk(
  region: Region,
  accounts: Account[],
): Promise<Map<number, Array<[number, number]> | null>> {
  const out = new Map<number, Array<[number, number]> | null>();
  let next = 0;
  async function worker(): Promise<void> {
    while (next < accounts.length) {
      const { account_id } = accounts[next++];
      try {
        out.set(account_id, await apiMarks(region, account_id));
      } catch {
        out.set(account_id, null);
      }
    }
  }
  await Promise.all(Array.from({ length: API_CONCURRENCY }, worker));
  return out;
}

export async function backfillMarkHolders(
  region: Region,
  { from = 0, limit, onProgress }: MarkHoldersBackfillOptions = {},
): Promise<MarkHoldersBackfillProgress> {
  const players = `${region}_players`;
  const snapshots = `${region}_tank_snapshots`;
  const vehicles = `${region}_vehicles`;
  const playerMarks = `${region}_player_marks`;
  const loadouts = `${region}_tank_loadouts`;
  const holders = `${region}_tank_mark_holders`;

  const total: MarkHoldersBackfillProgress = {
    cursor: from,
    examined: 0,
    written: 0,
    removed: 0,
    skipped: 0,
  };

  // The marks board backfill's planner hints, for its reason: the chunk's
  // `player_id` range is served exactly by the snapshots' primary key, and any
  // other plan over that table sorts gigabytes.
  const conn = await pgClient.reserve();
  try {
    await conn`SET enable_seqscan = off`;
    await conn`SET enable_bitmapscan = off`;
    await conn`SET jit = off`;

    for (;;) {
      if (limit != null && total.examined >= limit) break;
      const take =
        limit != null ? Math.min(CHUNK, limit - total.examined) : CHUNK;

      const ids = (await conn`
        SELECT id FROM ${conn(players)}
        WHERE id > ${total.cursor} AND soft_deleted_at IS NULL
        ORDER BY id
        LIMIT ${take}
      `) as unknown as Array<{ id: number }>;
      if (ids.length === 0) break;
      const first = ids[0].id;
      const last = ids[ids.length - 1].id;

      const accounts = (await conn`
        SELECT p.id, p.account_id
        FROM ${conn(players)} p
        WHERE p.id BETWEEN ${first} AND ${last}
          AND p.soft_deleted_at IS NULL
          AND (
            EXISTS (SELECT 1 FROM ${conn(playerMarks)} m
                    WHERE m.account_id = p.account_id)
            OR EXISTS (SELECT 1 FROM ${conn(loadouts)} t
                       WHERE t.account_id = p.account_id
                         AND t.marks IS NOT NULL)
          )
      `) as unknown as Account[];

      const answers = await readChunk(
        region,
        accounts.map((a) => ({ id: Number(a.id), account_id: Number(a.account_id) })),
      );
      const verified: number[] = [];
      const apiAccount: number[] = [];
      const apiTank: number[] = [];
      const apiMarksOf: number[] = [];
      for (const [accountId, marks] of answers) {
        if (marks == null) {
          total.skipped++;
          continue;
        }
        verified.push(accountId);
        for (const [tankId, m] of marks) {
          apiAccount.push(accountId);
          apiTank.push(tankId);
          apiMarksOf.push(m);
        }
      }

      if (verified.length > 0) {
        const [result] = (await withDeadlockRetry(
          () => conn`
          WITH acc AS (
            SELECT p.id, p.account_id
            FROM ${conn(players)} p
            WHERE p.account_id = ANY(${verified}::bigint[])
          ),
          api AS (
            SELECT * FROM unnest(
              ${apiAccount}::bigint[], ${apiTank}::int[], ${apiMarksOf}::int[]
            ) AS a(account_id, tank_id, marks)
          ),
          snap AS (
            SELECT a.account_id, s.player_id, s.tank_id, s.battles,
                   s.marks_on_gun AS m,
                   s.taken_at >= ${MARKS_RELIABLE_SINCE}::timestamptz
                     AS reliable,
                   lag(s.marks_on_gun) OVER (
                     PARTITION BY s.player_id, s.tank_id ORDER BY s.battles
                   ) AS prev
            FROM acc a
            JOIN ${conn(snapshots)} s ON s.player_id = a.id
            JOIN ${conn(vehicles)} v
              ON v.tank_id = s.tank_id AND v.tier >= ${MIN_MARKS_TIER}
            WHERE s.marks_on_gun IS NOT NULL
          ),
          lv AS (
            SELECT snap.account_id, snap.tank_id, snap.battles, snap.m,
                   snap.reliable, l.lvl,
                   max(snap.battles) FILTER (
                     WHERE snap.m < l.lvl AND snap.prev >= l.lvl
                   ) OVER (
                     PARTITION BY snap.player_id, snap.tank_id, l.lvl
                   ) AS dropped_at
            FROM snap CROSS JOIN (VALUES (1), (2), (3)) AS l(lvl)
          ),
          g AS (
            SELECT account_id, tank_id, lvl, max(dropped_at) AS dropped_at,
                   max(battles) AS newest_at,
                   min(battles) FILTER (
                     WHERE reliable AND m >= lvl
                       AND battles > COALESCE(dropped_at, -1)
                   ) AS reliable_by,
                   min(battles) FILTER (WHERE reliable AND m < lvl)
                     AS first_below
            FROM lv
            GROUP BY account_id, tank_id, lvl
          ),
          e AS (
            SELECT h.tank_id, h.account_id, h.marks, h.marked_by,
                   h.mark_observed,
                   NOT EXISTS (
                     SELECT 1 FROM ${conn(snapshots)} s
                     JOIN acc a ON a.account_id = h.account_id
                     WHERE s.player_id = a.id
                       AND s.tank_id = h.tank_id
                       AND s.battles = h.marked_by
                       AND s.marks_on_gun >= h.marks
                   ) AS from_reading
            FROM ${conn(holders)} h
            WHERE h.account_id = ANY(${verified}::bigint[])
          ),
          fin AS (
            SELECT COALESCE(g.tank_id, e.tank_id) AS tank_id,
                   COALESCE(g.account_id, e.account_id) AS account_id,
                   COALESCE(g.lvl, e.marks) AS marks,
                   -- Held only if Wargaming says so today. Dated by the
                   -- reliable snapshots, by a live reading's own battles, or
                   -- failing both by the newest row's battles, an upper bound.
                   CASE WHEN api.marks >= COALESCE(g.lvl, e.marks) THEN
                     COALESCE(
                       LEAST(
                         g.reliable_by,
                         CASE WHEN e.from_reading
                               AND e.marked_by > COALESCE(g.dropped_at, -1)
                              THEN e.marked_by END
                       ),
                       g.newest_at
                     )
                   END AS marked_by,
                   g.first_below, e.marked_by AS held_by,
                   e.mark_observed AS held_observed
            FROM g
            FULL JOIN e
              ON e.account_id = g.account_id
             AND e.tank_id = g.tank_id
             AND e.marks = g.lvl
            LEFT JOIN api
              ON api.account_id = COALESCE(g.account_id, e.account_id)
             AND api.tank_id = COALESCE(g.tank_id, e.tank_id)
          ),
          target AS (
            SELECT tank_id, account_id, marks, marked_by,
                   COALESCE(first_below < marked_by, false)
                     OR (marked_by = held_by AND COALESCE(held_observed, false))
                     AS mark_observed
            FROM fin
            WHERE marked_by IS NOT NULL
          ),
          up AS (
            INSERT INTO ${conn(holders)}
              (tank_id, account_id, marks, marked_by, mark_observed)
            SELECT tank_id, account_id, marks, marked_by, mark_observed
            FROM target
            ON CONFLICT (tank_id, account_id, marks) DO UPDATE
            SET marked_by = EXCLUDED.marked_by,
                mark_observed = EXCLUDED.mark_observed
            WHERE (${conn(holders)}.marked_by, ${conn(holders)}.mark_observed)
              IS DISTINCT FROM (EXCLUDED.marked_by, EXCLUDED.mark_observed)
            RETURNING 1
          ),
          del AS (
            DELETE FROM ${conn(holders)} h
            USING e
            WHERE h.tank_id = e.tank_id
              AND h.account_id = e.account_id
              AND h.marks = e.marks
              AND NOT EXISTS (
                SELECT 1 FROM target t
                WHERE t.tank_id = e.tank_id
                  AND t.account_id = e.account_id
                  AND t.marks = e.marks
              )
            RETURNING 1
          )
          SELECT (SELECT count(*) FROM up)::int AS written,
                 (SELECT count(*) FROM del)::int AS removed
        `,
        )) as unknown as Array<{ written: number; removed: number }>;
        total.written += result.written;
        total.removed += result.removed;
      }
      total.examined += ids.length;
      total.cursor = last;
      onProgress?.({ ...total });

      // A short page means the ordered scan reached the end of the table.
      if (ids.length < take) break;
    }
  } finally {
    // postgres.js issues no DISCARD on release: undo the hints so the pooled
    // connection is not left forcing index plans on every later query.
    try {
      await conn`RESET enable_seqscan`;
      await conn`RESET enable_bitmapscan`;
      await conn`RESET jit`;
    } catch {
      // A connection that died mid-run is discarded anyway.
    } finally {
      conn.release();
    }
  }

  return total;
}

/** Postgres' code for a transaction it killed to break a deadlock. */
const DEADLOCK = "40P01";

/**
 * Run a chunk again when Postgres picks it as a deadlock's victim. The live
 * writers touch the same rows (a profile refresh, the marks cron), and a chunk
 * is idempotent, so the cure is simply to retry: the first EU run died on one
 * after 460,000 accounts.
 */
async function withDeadlockRetry<T>(run: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code !== DEADLOCK || attempt >= 5) throw err;
      await new Promise((r) => setTimeout(r, attempt * 2000));
    }
  }
}
