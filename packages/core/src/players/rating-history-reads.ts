import { and, asc, eq, sql } from "drizzle-orm";
import {
  playerSnapshotsByRegion,
  tankSnapshotsByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { perRegion } from "@unicum.gg/core/db/prepared";
import type { Region } from "@unicum.gg/wargaming";

/**
 * The two reads behind the progression curve, prepared once per region.
 *
 * Pulled out of `rating-history.ts` for its length, and prepared for the reason
 * `perRegion` documents: a builder statement costs about 0.765ms less when the
 * query is not rebuilt on every call, and this curve is read by every one of
 * the profile's seven sections.
 *
 * **Two forms rather than one with an optional clause.** A placeholder fills a
 * VALUE, it cannot add or remove a `where`, so narrowing the series to one
 * vehicle is its own prepared statement. The alternative, building the query per
 * call whenever a vehicle is named, would leave the vehicle page paying exactly
 * what this removes.
 */

type TankSnapshots = (typeof tankSnapshotsByRegion)[Region];

/** Exactly the columns `TankSnapshotRow` consumes; keep the two in step. */
function snapshotColumns(t: TankSnapshots) {
  return {
    tankId: t.tankId,
    takenAt: t.takenAt,
    battles: t.battles,
    wins: t.wins,
    damageDealt: t.damageDealt,
    spotted: t.spotted,
    frags: t.frags,
    droppedCapturePoints: t.droppedCapturePoints,
    radioAssistedDamage: t.radioAssistedDamage,
    trackAssistedDamage: t.trackAssistedDamage,
  };
}

/**
 * Every snapshot the player holds, ascending.
 *
 * The read is deliberately UNBOUNDED and bounding it was measured as a loss; the
 * reasoning is in `tests/perf/critical-path.ts`, which also pins it at two
 * statements. The same-`taken_at` tie-break on battles is what lets a chunk
 * written under one `now()` replay in the order it happened.
 */
const wholeGarage = perRegion((region) => {
  const t = tankSnapshotsByRegion[region];
  return db
    .select(snapshotColumns(t))
    .from(t)
    .where(eq(t.playerId, sql.placeholder("playerId")))
    .orderBy(asc(t.takenAt), asc(t.battles))
    .prepare(`rating_history_snapshots_${region}`);
});

/** The same series narrowed to one vehicle, which is the primary key's prefix. */
const oneVehicle = perRegion((region) => {
  const t = tankSnapshotsByRegion[region];
  return db
    .select(snapshotColumns(t))
    .from(t)
    .where(
      and(
        eq(t.playerId, sql.placeholder("playerId")),
        eq(t.tankId, sql.placeholder("tankId")),
      ),
    )
    .orderBy(asc(t.takenAt), asc(t.battles))
    .prepare(`rating_history_snapshots_tank_${region}`);
});

export function readTankSnapshots(
  region: Region,
  playerId: number,
  tankId?: number,
) {
  return tankId === undefined
    ? wholeGarage(region).execute({ playerId })
    : oneVehicle(region).execute({ playerId, tankId });
}

/**
 * Every PR and WTR reading we hold for the player, ascending. One indexed range
 * read on `(player_id, taken_at)`.
 *
 * Unbounded, and read beside the tank snapshots rather than after them, which is
 * the same answer for one query fewer and one serial step fewer. It used to take
 * the window's first day and ask for two ranges, the readings from that day on
 * plus the single one before it, so the first day could carry the value standing
 * at the time. That day is derived from the tank snapshots, so the pair could
 * only be issued once they had come back: two more connections of the worker's
 * twelve, on the critical path of the site's busiest endpoint, where
 * `ratingHistory` measured 394ms at p50 in production against 179 for the
 * snapshot read and 7 for the rebuild (2026-12-27).
 *
 * The extra rows cost nothing and change nothing. A player holds 56 of these at
 * p50 and 222 at the most (EU, measured on accounts over 5,000 battles seen
 * inside a day), three narrow columns each, and the series only ever asks for
 * the latest reading at or before a given day: over a superset of the same
 * ascending rows, that answer is identical.
 */
const accountRatings = perRegion((region) => {
  const snapshots = playerSnapshotsByRegion[region];
  return db
    .select({
      takenAt: snapshots.takenAt,
      pr: snapshots.globalRating,
      wtr: snapshots.wtr,
    })
    .from(snapshots)
    .where(eq(snapshots.playerId, sql.placeholder("playerId")))
    .orderBy(asc(snapshots.takenAt))
    .prepare(`rating_history_account_ratings_${region}`);
});

export function readAccountRatings(region: Region, playerId: number) {
  return accountRatings(region).execute({ playerId });
}
