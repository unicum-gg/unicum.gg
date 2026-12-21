import { sql } from "drizzle-orm";
import {
  markRecords,
  playersByRegion,
  regionsWith,
  RegionCapability,
  tankMarkHoldersByRegion,
  tankSnapshotsByRegion,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { db } from "@unicum.gg/core/db";

/**
 * Find the new fastest three marks, read from `*_tank_mark_holders`.
 *
 * That table gets a row the moment a mark enters our data (a portal read, the
 * marks cron, the mod's garage), so a record is visible within minutes of the
 * read that found it, and this runs often enough to announce it then. A holder
 * counts when:
 *
 *  - **we saw the mark land** (`mark_observed`): otherwise it was already on the
 *    gun the first time we read the vehicle, and `marked_by` is when we started
 *    looking rather than what the mark took;
 *  - **the row is recent** (`WINDOW_HOURS`), which is what keeps a first run,
 *    or a backfill, from announcing the past;
 *  - **the mark itself is recent**: the player had a snapshot below three marks
 *    on the vehicle in the last `LANDED_DAYS`. A row can be written today for a
 *    mark from years ago (an account rebuilt, a parser fix re-reading a
 *    garage), and its `recorded_at` says nothing about that;
 *  - **nobody else on the vehicle took fewer battles**, ties going to whoever
 *    held it first.
 *
 * Queued in `mark_records`, keyed on (region, vehicle, account), so every tick
 * can read the same window again and a holder is announced once.
 */

/** How far back a tick looks: enough to survive a redeploy or a short outage. */
const WINDOW_HOURS = 6;
/** How recently the player must have been below three marks on the vehicle. */
const LANDED_DAYS = 30;

type Found = {
  tank_id: number | string;
  account_id: number | string;
  nickname: string;
  marked_by: number;
  recorded_at: string | Date;
  previous_account_id: number | string | null;
  previous_nickname: string | null;
  previous_marked_by: number | null;
};

/** The records a region holds in the last `windowHours`, queued or not, in
 * the shape `mark_records` stores. */
export async function findMarkRecords(
  region: Region,
  windowHours = WINDOW_HOURS,
): Promise<(typeof markRecords.$inferInsert)[]> {
  const holders = tankMarkHoldersByRegion[region];
  const players = playersByRegion[region];
  const snapshots = tankSnapshotsByRegion[region];
  const rows = (await db.execute(sql`
    SELECT f.tank_id, f.account_id, p.nickname, f.marked_by, f.recorded_at,
           prev.account_id AS previous_account_id,
           prevp.nickname AS previous_nickname,
           prev.marked_by AS previous_marked_by
    FROM ${holders} f
    INNER JOIN ${players} p
      ON p.account_id = f.account_id AND p.soft_deleted_at IS NULL
    LEFT JOIN LATERAL (
      SELECT o.account_id, o.marked_by FROM ${holders} o
      WHERE o.tank_id = f.tank_id AND o.marks = 3 AND o.account_id <> f.account_id
      ORDER BY o.marked_by LIMIT 1
    ) prev ON true
    LEFT JOIN ${players} prevp ON prevp.account_id = prev.account_id
    WHERE f.marks = 3 AND f.mark_observed
      AND f.recorded_at > now() - make_interval(hours => ${windowHours})
      AND (prev.marked_by IS NULL OR f.marked_by < prev.marked_by)
      AND EXISTS (
        SELECT 1 FROM ${snapshots} s
        WHERE s.player_id = p.id AND s.tank_id = f.tank_id
          AND s.marks_on_gun < 3
          AND s.taken_at > now() - make_interval(days => ${LANDED_DAYS})
      )
  `)) as unknown as Found[];
  return rows.map((r) => ({
    region,
    tankId: Number(r.tank_id),
    accountId: Number(r.account_id),
    nickname: r.nickname,
    markedBy: r.marked_by,
    markedAt: new Date(r.recorded_at),
    previousAccountId:
      r.previous_account_id == null ? null : Number(r.previous_account_id),
    previousNickname: r.previous_nickname,
    previousMarkedBy: r.previous_marked_by,
  }));
}

async function detectRegion(region: Region): Promise<number> {
  const values = await findMarkRecords(region);
  if (values.length === 0) return 0;
  const inserted = await db
    .insert(markRecords)
    .values(values)
    .onConflictDoNothing()
    .returning({ tankId: markRecords.tankId });
  return inserted.length;
}

/** Queue every region's new records. Answers how many were new. A region
 * that fails is logged and skipped, so one cannot hold the others back. */
export async function detectMarkRecords(): Promise<number> {
  let found = 0;
  for (const region of regionsWith(RegionCapability.Players)) {
    try {
      found += await detectRegion(region);
    } catch (err) {
      console.error(`[mark-records] ${region} detection failed:`, err);
    }
  }
  return found;
}
