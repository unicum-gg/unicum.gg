import { sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import {
  tankSnapshotsByRegion,
  type PlayerTankMasteryLanding,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

/**
 * When this player's Mastery Badge on the vehicle entered our data: the first
 * snapshot carrying the level the newest one shows.
 *
 * Read off the snapshots alone, unlike the marks, which have a holders table of
 * their own: `tanks/stats` returns the badge on every read, so every snapshot
 * carries it and there is no carried-forward value to tell apart from a
 * reading. Wargaming reports the best badge ever earned rather than the latest,
 * so the level never comes down and the first snapshot at it is when it
 * landed, at the latest.
 *
 * `observed` says a snapshot below that level came first, which is what keeps
 * the bound close; without one the badge was already there the first time we
 * read the vehicle, and both figures are when we started looking.
 *
 * The primary key's `(player_id, tank_id)` prefix takes it straight to the
 * pair. Null when the player holds no badge on the vehicle.
 */
export async function readMasteryLanding(
  region: Region,
  playerId: number,
  tankId: number,
): Promise<PlayerTankMasteryLanding | null> {
  const snapshots = tankSnapshotsByRegion[region];
  const [row] = (await db.execute(sql`
    WITH s AS (
      SELECT battles, taken_at, mark_of_mastery AS m
      FROM ${snapshots}
      WHERE player_id = ${playerId}
        AND tank_id = ${tankId}
        AND mark_of_mastery IS NOT NULL
    ),
    lvl AS (
      SELECT m AS level FROM s ORDER BY battles DESC LIMIT 1
    ),
    hit AS (
      SELECT s.battles, s.taken_at
      FROM s, lvl
      WHERE s.m >= lvl.level
      ORDER BY s.battles
      LIMIT 1
    )
    SELECT lvl.level, hit.battles, hit.taken_at,
           EXISTS (
             SELECT 1 FROM s
             WHERE s.m < lvl.level AND s.battles < hit.battles
           ) AS observed
    FROM lvl, hit
    WHERE lvl.level BETWEEN 1 AND 4
  `)) as unknown as {
    level: number;
    battles: number;
    taken_at: Date | string;
    observed: boolean;
  }[];
  if (!row) return null;
  return {
    level: Number(row.level),
    markedBy: Number(row.battles),
    observed: Boolean(row.observed),
    markedAt: new Date(row.taken_at).toISOString(),
  };
}
