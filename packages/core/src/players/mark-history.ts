import { sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import {
  MARKS_RELIABLE_SINCE,
  MIN_MARKS_TIER,
  tankSnapshotsByRegion,
  type PlayerTankMarkPoint,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

/**
 * How the Marks of Excellence on one player's vehicle moved, one point per
 * snapshot that says something, oldest first.
 *
 * Two series in one, because two sources stand behind them. The mark count is
 * known for everybody (the portal reads it, `carryForwardMarks` copies it onto
 * the snapshots in between) but only as a step from 0 to 3, and only from
 * `MARKS_RELIABLE_SINCE`, before which the column held battle counts as often
 * as marks. The percentage is the game's own damage rating, the figure the
 * marks are awarded on, and only the mod reads it, so it exists for its users
 * alone; it is taken whatever the date, since that bug never touched it.
 *
 * A snapshot carrying no percentage is kept only where the count moved (and
 * the last one, so the line reaches today): a player with no mod has a
 * snapshot per day played and the same count on nearly all of them, and
 * shipping hundreds of identical steps to draw three is the payload's cost
 * with nothing on the chart for it.
 *
 * The primary key's `(player_id, tank_id)` prefix takes the read straight to
 * the pair, in battles order, which is time order for one vehicle.
 */
export async function readMarkHistory(
  region: Region,
  playerId: number,
  tankId: number,
  tier: number | null,
): Promise<PlayerTankMarkPoint[]> {
  // Wargaming awards no mark below tier V; whatever a row there carries is a
  // battle count in the wrong column (see `MIN_MARKS_TIER`).
  if (tier !== null && tier < MIN_MARKS_TIER) return [];
  const snapshots = tankSnapshotsByRegion[region];
  const rows = (await db.execute(sql`
    SELECT s.taken_at, s.battles,
           CASE WHEN s.taken_at >= ${MARKS_RELIABLE_SINCE}::timestamptz
                THEN s.marks_on_gun END AS marks,
           s.mark_percent AS percent
    FROM ${snapshots} s
    WHERE s.player_id = ${playerId}
      AND s.tank_id = ${tankId}
      AND (
        s.mark_percent IS NOT NULL
        OR (s.marks_on_gun IS NOT NULL
            AND s.taken_at >= ${MARKS_RELIABLE_SINCE}::timestamptz)
      )
    ORDER BY s.battles
  `)) as unknown as {
    taken_at: Date | string;
    battles: number;
    marks: number | null;
    percent: number | null;
  }[];

  const points: PlayerTankMarkPoint[] = rows.map((r) => ({
    at: new Date(r.taken_at).toISOString(),
    battles: Number(r.battles),
    // Clamped rather than trusted: the guard that writes the column only
    // rejects values outside 0 to 3, and a chart is not the place to find out.
    marks:
      r.marks == null ? null : Math.min(3, Math.max(0, Number(r.marks))),
    percent: r.percent == null ? null : Number(r.percent),
  }));

  const kept: PlayerTankMarkPoint[] = [];
  let lastMarks: number | null = null;
  points.forEach((p, i) => {
    const moved = p.marks !== null && p.marks !== lastMarks;
    if (p.percent !== null || moved || i === points.length - 1) kept.push(p);
    if (p.marks !== null) lastMarks = p.marks;
  });
  return kept;
}
