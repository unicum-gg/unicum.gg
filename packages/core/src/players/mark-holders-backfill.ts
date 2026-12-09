import { MIN_MARKS_TIER } from "@unicum.gg/shared";
import { pgClient } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";

/**
 * Seed `*_tank_mark_holders` from the marks already sitting in the snapshots.
 *
 * From here on the table is written whenever a mark is, but every mark read
 * before it existed is only in `*_tank_snapshots`. This walks the history of
 * each account whose marks were ever read (by the portal, `*_player_marks`, or
 * by the mod, `*_tank_loadouts`), which is every account that can hold a known
 * mark at all: about 950,000 on EU against 2.1 million tracked.
 *
 * **Computed inside Postgres, one `INSERT ... SELECT` per chunk of players**,
 * with the definition the live writer uses (`recordMarkHolders`): a level's
 * battles are the first snapshot carrying it, and it was seen landing when any
 * reading below it exists. The first version folded the rows in TypeScript and
 * moved every snapshot row out and every holder row back over the network,
 * which measured 438 seconds for 4,000 EU accounts and 455,718 holder rows,
 * dozens of hours for the region. A mark below tier V is a battle count in the
 * wrong column (`MIN_MARKS_TIER`), so the vehicles' tier is joined on.
 *
 * A row a live write already holds is only ever lowered, never raised, since
 * that write may have dated the mark by the battles the portal read it at,
 * which no snapshot carries. Deliberate rather than a cron, like the marks
 * board's own backfill, and resumable the same way, by `--from`.
 */

/** Accounts per chunk: a few hundred thousand holder rows on the oldest ids. */
const CHUNK = 2000;

export type MarkHoldersBackfillProgress = {
  /** The highest `players.id` this chunk covered, what `--from` resumes at. */
  cursor: number;
  examined: number;
  /** Holder rows inserted or lowered (one per vehicle and level). */
  written: number;
};

export type MarkHoldersBackfillOptions = {
  from?: number;
  limit?: number;
  onProgress?: (p: MarkHoldersBackfillProgress) => void;
};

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

      const written = await conn`
        INSERT INTO ${conn(holders)}
          (tank_id, account_id, marks, marked_by, mark_observed)
        SELECT s.tank_id, p.account_id, l.lvl,
               min(s.battles) FILTER (WHERE s.marks_on_gun >= l.lvl),
               COALESCE(bool_or(s.marks_on_gun < l.lvl), false)
        FROM ${conn(players)} p
        JOIN ${conn(snapshots)} s ON s.player_id = p.id
        JOIN ${conn(vehicles)} v
          ON v.tank_id = s.tank_id AND v.tier >= ${MIN_MARKS_TIER}
        CROSS JOIN (VALUES (1), (2), (3)) AS l(lvl)
        WHERE p.id BETWEEN ${first} AND ${last}
          AND p.soft_deleted_at IS NULL
          AND s.marks_on_gun IS NOT NULL
          AND (
            EXISTS (SELECT 1 FROM ${conn(playerMarks)} m
                    WHERE m.account_id = p.account_id)
            OR EXISTS (SELECT 1 FROM ${conn(loadouts)} t
                       WHERE t.account_id = p.account_id
                         AND t.marks IS NOT NULL)
          )
        GROUP BY s.tank_id, p.account_id, l.lvl
        HAVING min(s.battles) FILTER (WHERE s.marks_on_gun >= l.lvl) IS NOT NULL
        ON CONFLICT (tank_id, account_id, marks) DO UPDATE
        SET marked_by = EXCLUDED.marked_by,
            mark_observed = EXCLUDED.mark_observed
        WHERE EXCLUDED.marked_by < ${conn(holders)}.marked_by
      `;
      total.written += written.count;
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
