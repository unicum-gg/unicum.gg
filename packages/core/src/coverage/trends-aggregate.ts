import { sql } from "drizzle-orm";
import {
  coverageTrendsByRegion,
  playersByRegion,
  playerSnapshotsByRegion,
  RegionCapability,
  regionsWith,
} from "@unicum.gg/shared";
import { type Region } from "@unicum.gg/wargaming";
import { db } from "@unicum.gg/core/db";
import { scheduleCron } from "@unicum.gg/core/cron/scheduler";

/**
 * Precompute the /coverage snapshot-trend aggregates off the request path.
 *
 * The three source queries (a rolling 24h count and two 30-day daily
 * histograms, the per-player MIN(taken_at) CTE being the ~24s heaviest) are
 * full seq-scans of the 10M+ row *_player_snapshots tables. They have no cheap
 * `players`-table proxy, so on the request path a cold cache let a thundering
 * herd fire several of them concurrently and saturate the shared host's CPU/IO,
 * which is what drags every other DB read (loadPlayerInitialData, the
 * leaderboard boards) into the seconds at peak. This cron runs them once an
 * hour into the singleton `${region}_coverage_trends` row so /coverage reads a
 * single cheap row instead. The read never falls back to the scan, so the herd
 * is structurally gone, not just cached over.
 */

// Hourly at :15, which the hardware now affords.
//
// This was daily for a while, and the reason is worth keeping. The three reads
// below are full seq-scans, and on the old OVH host the tick measured **156
// seconds** for the three regions (`eu recomputed in 130415ms`). While it ran,
// Postgres was monopolised, `loadPlayerInitialData` went from 0.5s to 20s+, the
// web workers queued behind it and the site answered 503. At one tick per hour
// that window opened 24 times a day, so the cadence had to go.
//
// The same tick on the current host measures **31 seconds** (eu 23845ms, na
// 4610ms, asia 2349ms, observed 2026-08-30 on the first run after the move).
// The queries did not change, the disk and the cores did. A 31s scan every hour
// is a cost this database absorbs without the request path noticing, so the
// page goes back to being what it is meant to be: a live dashboard rather than
// yesterday's photo.
//
// None of that makes the work less wasteful, and the real fix is still the same
// one: a player's FIRST snapshot never changes once written, and 29 of the 30
// daily buckets are closed for good. Only the current day still moves.
// Maintaining those incrementally (a `first_snapshot_at` column filled once on
// insert, a per-day rollup row frozen when the day ends) would make this cheap
// enough to run on request. Until that exists, hourly is the cadence the
// hardware pays for.
//
// If this ever moves to a smaller machine, measure the tick before trusting
// this line: the 503s above are what a too-fast cadence costs.
//
// Back to daily on 2026-09-15, because the paragraph above happened again and
// the machine was never the variable. Measured live at 12:15 UTC: the tick held
// two of these scans at 143s apiece, Postgres went to 73 active backends with
// every one of them waiting on LWLock, and `db loadPlayerInitialData` inside a
// player request measured **205 seconds**. The homepage, which touches no
// snapshot table, still answered in 106ms while a player page took 24s — that
// split is the signature of this cron, not of a slow site. Cancelling the two
// scans took the player page back to 161ms within seconds.
//
// What actually changed is the table, not the host: these are full seq-scans,
// so the tick's cost grows with every row ever written, and *_player_snapshots
// is now 17M rows / 10 GB for EU alone. A cadence justified by "the hardware
// now affords it" was therefore always going to expire on its own. Daily is
// ample for a 30-day trend, and the read path never runs the scan.
const COVERAGE_TRENDS_SCHEDULE = "15 4 * * *";

// Must match the read path's `buildDaySeries` window in the coverage service:
// the cron fetches this many days of raw buckets, the reader renders the same
// dense window anchored to its own "today".
const DAYS_WINDOW = 30;

// Application-level single-flight, per region. The cron_leader lease and
// scheduleCron's in-flight guard already stop a second TICK, but they cannot
// stop the boot seed (`runInitialIfEmpty`) from racing the first scheduled tick
// for the same region inside one process — both call recompute. Coalescing here
// guarantees the ~24s scan for a region never runs twice at once.
const inFlight = new Map<Region, Promise<void>>();

/**
 * Recompute one region's trends row: run the three heavy reads, then replace
 * the singleton row inside one transaction (delete + insert, like the
 * leaderboard materializers). Stores the histogram buckets raw so the reader
 * re-anchors the window; the return shape stays the service's concern.
 */
export function recomputeCoverageTrends(region: Region): Promise<void> {
  const existing = inFlight.get(region);
  if (existing) return existing;

  const p = (async () => {
    const t = playerSnapshotsByRegion[region];
    const players = playersByRegion[region];
    const target = coverageTrendsByRegion[region];
    const [last24h, dailyRows, firstsRows] = await Promise.all([
      db
        .execute<{ count: string }>(
          sql`SELECT COUNT(*)::text AS count FROM ${t} WHERE taken_at > NOW() - INTERVAL '24 hours'`,
        )
        .then((r) => Number(r[0]?.count ?? 0)),
      db.execute<{ day: string; count: string }>(
        sql`SELECT date_trunc('day', taken_at)::text AS day, COUNT(*)::text AS count
            FROM ${t}
            WHERE taken_at > NOW() - (${DAYS_WINDOW} || ' days')::interval
            GROUP BY day
            ORDER BY day`,
      ),
      // Reads the stamp the snapshot write lays down (players.first_snapshot_at)
      // instead of re-deriving it. The old form was a full aggregate of
      // *_player_snapshots — `MIN(taken_at) GROUP BY player_id` over 17M rows —
      // to recompute dates that can never change once written. It cost 143s and,
      // far worse, evicted the page cache every other query lives on. Same
      // series, a range scan of a narrow column.
      db.execute<{ day: string; count: string }>(
        sql`SELECT date_trunc('day', first_snapshot_at)::text AS day, COUNT(*)::text AS count
            FROM ${players}
            WHERE first_snapshot_at > NOW() - (${DAYS_WINDOW} || ' days')::interval
            GROUP BY day
            ORDER BY day`,
      ),
    ]);

    await db.transaction(async (tx) => {
      await tx.delete(target);
      await tx.insert(target).values({
        id: 1,
        playerSnapshotsLast24h: last24h,
        playerSnapshotsDaily: dailyRows.map((r) => ({
          day: r.day,
          count: r.count,
        })),
        firstSnapshotsDaily: firstsRows.map((r) => ({
          day: r.day,
          count: r.count,
        })),
      });
    });
  })().finally(() => inFlight.delete(region));

  inFlight.set(region, p);
  return p;
}

/**
 * Recompute every region SEQUENTIALLY. The whole point is to serialize this
 * cost off the request path, so the three regions' heavy scans must never stack
 * concurrently on the shared pool. One region's failure is logged, not fatal.
 * Returns how many regions succeeded.
 */
export async function refreshCoverageTrends(): Promise<number> {
  let ok = 0;
  for (const region of regionsWith(RegionCapability.Players)) {
    try {
      const start = Date.now();
      await recomputeCoverageTrends(region);
      ok++;
      console.log(
        `[coverage-trends-cron] ${region} recomputed in ${Date.now() - start}ms`,
      );
    } catch (err) {
      console.error(`[coverage-trends-cron] ${region} failed:`, err);
    }
  }
  return ok;
}

// Seed on boot so the table isn't empty (and /coverage's growth curves flat at
// zero) for up to an hour after a fresh deploy. Only regions with no row yet.
async function runInitialIfEmpty(): Promise<void> {
  try {
    for (const region of regionsWith(RegionCapability.Players)) {
      const table = coverageTrendsByRegion[region];
      const existing = await db.select({ id: table.id }).from(table).limit(1);
      if (existing.length > 0) continue;
      console.log(`[coverage-trends-cron] ${region} empty, seeding`);
      try {
        await recomputeCoverageTrends(region);
      } catch (err) {
        console.error(`[coverage-trends-cron] ${region} seed failed:`, err);
      }
    }
  } catch (err) {
    console.error("[coverage-trends-cron] initial seed failed:", err);
  }
}

export function startCoverageTrendsCron(): void {
  if (
    scheduleCron("coverage-trends-cron", COVERAGE_TRENDS_SCHEDULE, async () => {
      const n = await refreshCoverageTrends();
      console.log(
        `[coverage-trends-cron] refreshed ${n}/${regionsWith(RegionCapability.Players).length} regions`,
      );
    })
  ) {
    console.log(
      `[coverage-trends-cron] scheduled (${COVERAGE_TRENDS_SCHEDULE})`,
    );
    void runInitialIfEmpty();
  }
}
