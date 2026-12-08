import { MIN_MARKS_TIER } from "@unicum.gg/shared";
import { pgClient } from "@unicum.gg/core/db";
import { getVehicleEncyclopedia } from "@unicum.gg/core/wargaming/wot/tanks/encyclopedia";
import {
  MARK_LEVELS,
  createMarkProgress,
} from "@unicum.gg/core/wargaming/wot/players/top/by-tank/marks";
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
 * The first-sighting rule is `createMarkProgress`, the one the nightly walk
 * used for the same figures, and it reads the whole (player, vehicle) history
 * in ascending battles, so a re-run writes the same rows and overwrites
 * whatever a live write put there with the same answer.
 *
 * Deliberate rather than a cron, like the marks board's own backfill beside
 * it, and resumable the same way, by `--from`.
 */

/** Accounts per pass, the marks board backfill's own measured size. */
const CHUNK = 2000;

export type MarkHoldersBackfillProgress = {
  /** The highest `players.id` this chunk covered, what `--from` resumes at. */
  cursor: number;
  examined: number;
  /** Holder rows written (one per vehicle and level). */
  written: number;
};

export type MarkHoldersBackfillOptions = {
  from?: number;
  limit?: number;
  onProgress?: (p: MarkHoldersBackfillProgress) => void;
};

type SnapshotRow = {
  account_id: number | string;
  tank_id: number;
  battles: number;
  marks_on_gun: number;
};

type HolderRow = {
  tank_id: number;
  account_id: number;
  marks: number;
  marked_by: number;
  mark_observed: boolean;
};

export async function backfillMarkHolders(
  region: Region,
  { from = 0, limit, onProgress }: MarkHoldersBackfillOptions = {},
): Promise<MarkHoldersBackfillProgress> {
  const encyclopedia = await getVehicleEncyclopedia(region);
  // A mark below tier V is a battle count stored in the wrong column (see
  // `MIN_MARKS_TIER`), and so is one on a vehicle the catalogue does not know.
  const marksVehicle = (tankId: number): boolean =>
    (encyclopedia[String(tankId)]?.tier ?? 0) >= MIN_MARKS_TIER;

  const players = `${region}_players`;
  const snapshots = `${region}_tank_snapshots`;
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
        SELECT p.id
        FROM ${conn(players)} p
        WHERE p.id > ${total.cursor}
          AND p.soft_deleted_at IS NULL
        ORDER BY p.id
        LIMIT ${take}
      `) as unknown as Array<{ id: number }>;
      if (ids.length === 0) break;
      const playerIds = ids.map((r) => r.id);

      const rows = (await conn`
        SELECT p.account_id, s.tank_id, s.battles, s.marks_on_gun
        FROM ${conn(players)} p
        INNER JOIN ${conn(snapshots)} s ON s.player_id = p.id
        WHERE p.id = ANY(${playerIds})
          AND (
            EXISTS (SELECT 1 FROM ${conn(playerMarks)} m
                    WHERE m.account_id = p.account_id)
            OR EXISTS (SELECT 1 FROM ${conn(loadouts)} l
                       WHERE l.account_id = p.account_id
                         AND l.marks IS NOT NULL)
          )
          AND s.marks_on_gun IS NOT NULL
        ORDER BY s.player_id, s.tank_id, s.battles
      `) as unknown as SnapshotRow[];

      const out: HolderRow[] = [];
      const progress = createMarkProgress();
      let key = "";
      let pending: { accountId: number; tankId: number } | null = null;
      const flush = () => {
        if (!pending || !marksVehicle(pending.tankId)) return;
        for (const level of MARK_LEVELS) {
          const at = progress.firstAt(level);
          if (at == null) continue;
          out.push({
            tank_id: pending.tankId,
            account_id: pending.accountId,
            marks: level,
            marked_by: at,
            mark_observed: progress.observed(level),
          });
        }
      };
      for (const row of rows) {
        const k = `${row.account_id}:${row.tank_id}`;
        if (k !== key) {
          flush();
          progress.reset();
          key = k;
          pending = {
            accountId: Number(row.account_id),
            tankId: Number(row.tank_id),
          };
        }
        progress.see(Number(row.battles), row.marks_on_gun);
      }
      flush();

      for (let i = 0; i < out.length; i += 5000) {
        const slice = out.slice(i, i + 5000);
        await conn`
          INSERT INTO ${conn(holders)} ${conn(
            slice,
            "tank_id",
            "account_id",
            "marks",
            "marked_by",
            "mark_observed",
          )}
          ON CONFLICT (tank_id, account_id, marks) DO UPDATE
          SET marked_by = EXCLUDED.marked_by,
              mark_observed = EXCLUDED.mark_observed
        `;
      }
      total.written += out.length;
      total.examined += ids.length;
      total.cursor = playerIds[playerIds.length - 1];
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
