import { sql, type SQL } from "drizzle-orm";
import { MARKS_RELIABLE_SINCE, tankSnapshotsByRegion } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

/**
 * When a player's snapshots of one vehicle first show `level` marks, as a
 * subquery yielding one row of `first_at` (the battles of that snapshot, or
 * null) and `first_below` (the battles of the first one showing fewer).
 *
 * Two rules decide which snapshots can date a mark, and the backfill's
 * set-based copy in `mark-holders-backfill.ts` applies the same two:
 *
 * - Only those taken from `MARKS_RELIABLE_SINCE`: before it the marks column
 *   held battle counts as often as marks, and real marks were written onto
 *   snapshots older than the reading. A mark only those rows carry is
 *   unverified: the portal answered 0 for four of the five fastest BZ-72-1
 *   "holders" resting on one June row each (2026-12-10).
 * - Only those after the last DROP below the level. A mark never comes off a
 *   gun, and nothing we store lowers one either (`carryForwardMarks` copies the
 *   previous value, a reading is a reading), so a snapshot showing fewer marks
 *   than the one before it is a real reading proving the earlier value false.
 *   A value that merely stays below is not one: a portal read whose battles no
 *   snapshot has is never written to the snapshots, so the next ones carry the
 *   older, lower value forward and must not undo the holder that read made.
 */
export function markLandingSql(
  region: Region,
  playerId: SQL | number,
  tankId: SQL | number,
  level: SQL | number,
): SQL {
  const snapshots = tankSnapshotsByRegion[region];
  return sql`(
    SELECT min(y.battles) FILTER (
             WHERE y.reliable
               AND y.m >= ${level}
               AND y.battles > COALESCE(y.dropped_at, -1)
           ) AS first_at,
           min(y.battles) FILTER (WHERE y.reliable AND y.m < ${level})
             AS first_below
    FROM (
      SELECT x.battles, x.m, x.reliable,
             max(x.battles) FILTER (
               WHERE x.m < ${level} AND x.prev >= ${level}
             ) OVER () AS dropped_at
      FROM (
        SELECT s.battles, s.marks_on_gun AS m,
               s.taken_at >= ${MARKS_RELIABLE_SINCE}::timestamptz AS reliable,
               lag(s.marks_on_gun) OVER (ORDER BY s.battles) AS prev
        FROM ${snapshots} s
        WHERE s.player_id = ${playerId}
          AND s.tank_id = ${tankId}
          AND s.marks_on_gun IS NOT NULL
      ) x
    ) y
  )`;
}

/**
 * When a mark was in our data at the latest, as a scalar expression: the
 * `taken_at` of the snapshot at `markedBy` battles (the one `marked_by` was
 * read from), or the holder row's `recorded_at` when that is earlier or no
 * snapshot has those battles (a portal reading is dated by its own battles,
 * which no snapshot may share, see `MarkReading`).
 *
 * Both are upper bounds and nothing better exists: Wargaming dates a mark
 * nowhere, and we only learn of one when we read the portal, so the mark
 * landed somewhere between the read before and this one. No lower bound is
 * published, deliberately: a snapshot showing fewer marks may carry an older
 * value forward (`carryForwardMarks`) rather than a reading, so it proves
 * nothing about when the mark was not there yet. `recordedAt` is null where
 * the caller has no holder row (a mod user read from their own snapshots).
 */
export function markedAtSql(
  region: Region,
  playerId: SQL,
  tankId: SQL | number,
  markedBy: SQL,
  recordedAt: SQL | null,
): SQL {
  const snapshots = tankSnapshotsByRegion[region];
  // LEAST ignores nulls in Postgres, so either bound alone still answers.
  return sql`LEAST(
    (SELECT s.taken_at FROM ${snapshots} s
      WHERE s.player_id = ${playerId}
        AND s.tank_id = ${tankId}
        AND s.battles = ${markedBy}),
    ${recordedAt ?? sql`NULL::timestamptz`}
  )`;
}
