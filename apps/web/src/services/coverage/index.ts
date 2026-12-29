import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import {
  clanRefreshQueueByRegion,
  clansByRegion,
  coverageStatsByRegion,
  playerRefreshQueueByRegion,
  playersByRegion,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { getCoverageStatsUncached, type CoverageScan } from "./scan";

/**
 * What a reader is served: the region's measurement, plus the instant it was
 * taken at.
 *
 * `computedAt` is read off the materialized row rather than from the clock, so
 * the page states the age of what it is showing instead of implying it is live.
 * It is not part of {@link CoverageScan} because it belongs to the row the scan
 * is written into, not to the scan.
 */
export type CoverageStats = CoverageScan & { computedAt: Date };

/**
 * Bump this whenever {@link CoverageScan} gains, loses or renames a field.
 *
 * The row is a payload stored whole, so a deploy that adds a field meets rows
 * written by the deploy before it, and the endpoint validates its own response:
 * the stored object is missing the new key, `jsonResponse` refuses it and the
 * page 500s on every reader until the hour runs out. Measured while adding the
 * clan rotation's breakdown, 2026-12-24: `/coverage` answered 500 with
 * `expected array, received undefined` at `clanRefreshPolicy`, on a row that was
 * perfectly valid for the code that wrote it.
 *
 * This is the `SHAPE_VERSION` the Redis caches carry in their key
 * (`mapcatalog:v10:`, `tankdetail:v28:`), which this one has nowhere to put: it
 * is a Postgres row keyed on a constant, so the version lives in the payload and
 * is compared on read. A row of another shape is treated as ABSENT rather than
 * stale: a stale row is served and replaced behind the reader, which is exactly
 * what must not happen to one that cannot be served at all.
 */
const SHAPE_VERSION = 1;

/** What actually goes in the jsonb column: the scan, plus the shape it is. */
type StoredCoverageScan = CoverageScan & { shapeVersion?: number };

// How long a materialized row stands before a reader schedules its replacement.
// An hour, which is exactly what the cache this replaces always claimed and
// never delivered.
const STATS_TTL_MS = 60 * 60 * 1000;

// How long a claimed refresh may run before another reader may claim it again.
// Generous against the ~20s the scans take, so a worker killed mid-refresh
// costs one stale window rather than wedging the row for good.
const REFRESH_LEASE_MS = 5 * 60 * 1000;

/**
 * Run the scans and replace the region's singleton row.
 *
 * `computed_at` is stamped here, after the work, and never by the claim below.
 * It is what the page prints, so a row marked fresh while it still holds the
 * previous hour's figures would be the one lie this whole change exists to stop
 * telling.
 */
async function recomputeCoverageStats(region: Region): Promise<CoverageStats> {
  const table = coverageStatsByRegion[region];
  const scan = await getCoverageStatsUncached(region);
  const payload: StoredCoverageScan = { ...scan, shapeVersion: SHAPE_VERSION };
  const computedAt = new Date();
  await db
    .insert(table)
    .values({ id: 1, payload, computedAt, refreshStartedAt: null })
    .onConflictDoUpdate({
      target: table.id,
      set: { payload, computedAt, refreshStartedAt: null },
    });
  return { ...scan, computedAt };
}

/**
 * Take the refresh for this region, or decline because somebody already holds
 * it.
 *
 * One conditional UPDATE, so the five web workers that reach the same expiry
 * together settle it in Postgres instead of each starting its own set of
 * full-table scans. The `unstable_cache` this replaces had no equivalent, which
 * is how a single expiry put a dozen concurrent scans on the database.
 */
async function claimCoverageRefresh(region: Region): Promise<boolean> {
  const table = coverageStatsByRegion[region];
  const now = Date.now();
  const claimed = await db
    .update(table)
    .set({ refreshStartedAt: new Date(now) })
    .where(
      and(
        eq(table.id, 1),
        lt(table.computedAt, new Date(now - STATS_TTL_MS)),
        or(
          isNull(table.refreshStartedAt),
          lt(table.refreshStartedAt, new Date(now - REFRESH_LEASE_MS)),
        ),
      ),
    )
    .returning({ id: table.id });
  return claimed.length > 0;
}

function toDate(v: Date | string | null): Date | null {
  if (v === null) return null;
  return v instanceof Date ? v : new Date(v);
}

/**
 * Dates do not survive jsonb, so the three the payload carries come back as ISO
 * strings and are re-hydrated here, keeping the documented `Date | null` shape
 * for every caller.
 */
function reviveCoverageStats(
  stored: StoredCoverageScan,
  computedAt: Date,
): CoverageStats {
  // The shape marker is storage bookkeeping and not part of the documented
  // response, so it is dropped here rather than spread into it.
  const rest = { ...stored };
  delete rest.shapeVersion;
  const c = rest as CoverageScan & {
    activity: {
      lastPlayerSnapshotAt: Date | string | null;
      lastClanRefreshAt: Date | string | null;
    };
    funFacts: { oldestPlayerSnapshotAt: Date | string | null };
  };
  return {
    ...c,
    computedAt,
    activity: {
      ...c.activity,
      lastPlayerSnapshotAt: toDate(c.activity.lastPlayerSnapshotAt),
      lastClanRefreshAt: toDate(c.activity.lastClanRefreshAt),
    },
    funFacts: {
      ...c.funFacts,
      oldestPlayerSnapshotAt: toDate(c.funFacts.oldestPlayerSnapshotAt),
    },
  };
}

/** What {@link readLiveReadings} takes at the instant of the request. */
type LiveReadings = {
  lastPlayerSnapshotAt: Date | null;
  lastClanRefreshAt: Date | null;
  clanRefreshQueue: number;
  playerRefreshQueue: number;
};

/**
 * The four figures that say what the tracker is doing RIGHT NOW, read at the
 * instant of the request rather than out of the row.
 *
 * Everything else on this page is a measurement, and an hour-old measurement is
 * honestly dated by `computedAt`. These four are not measurements of the region,
 * they are readings of a process that moves every few seconds, and a frozen one
 * does not read as old, it reads as a different answer.
 *
 * The two stamps are the worst of it, because the page renders them as
 * `now - value` against the reader's own clock: a frozen one drifts by exactly
 * the age of the row and reaches 59 minutes just before each refresh. Measured
 * on EU at 20 minutes of row age, both printed "20 minutes ago" while the
 * pipeline and the clan backfill had each written 6 seconds earlier. Two
 * continuous writers cannot agree to the minute, and that they did was the whole
 * tell. A stale count is old, a stale timestamp accuses a healthy pipeline of
 * having stopped.
 *
 * All four are affordable, which is the line drawn here: the stamps are an
 * index-only scan backward over one column (0.310 ms and 0.263 ms, 6 shared
 * buffer hits each) and the queues are counts of tables holding single digits
 * (1.5 ms and 0.8 ms). `snapshotBacklog` moves just as fast and is deliberately
 * NOT here: it is a filtered scan of the whole players table at 1,637 ms, one of
 * the aggregates this entire change exists to take off the request path. It
 * stays hourly and the page dates it.
 */
async function readLiveReadings(region: Region): Promise<LiveReadings> {
  const playersTable = playersByRegion[region];
  const clansTable = clansByRegion[region];
  const [player, clan, playerQueue, clanQueue] = await Promise.all([
    db.execute<{ at: string | null }>(
      sql`SELECT MAX(last_seen_at)::text AS at FROM ${playersTable}`,
    ),
    db.execute<{ at: string | null }>(
      sql`SELECT MAX(last_refreshed_at)::text AS at FROM ${clansTable}`,
    ),
    db.execute<{ count: string }>(
      sql`SELECT COUNT(*)::text AS count FROM ${playerRefreshQueueByRegion[region]}`,
    ),
    db.execute<{ count: string }>(
      sql`SELECT COUNT(*)::text AS count FROM ${clanRefreshQueueByRegion[region]}`,
    ),
  ]);
  return {
    lastPlayerSnapshotAt: toDate(player[0]?.at ?? null),
    lastClanRefreshAt: toDate(clan[0]?.at ?? null),
    playerRefreshQueue: Number(playerQueue[0]?.count ?? 0),
    clanRefreshQueue: Number(clanQueue[0]?.count ?? 0),
  };
}

/** Lay the live readings over a payload, whether it came from the row or from
 * a recompute. Both paths must agree, or the figures a reader sees would depend
 * on which of them served them. */
function withLiveReadings(stats: CoverageStats, live: LiveReadings): CoverageStats {
  return {
    ...stats,
    clanRefreshQueue: live.clanRefreshQueue,
    playerRefreshQueue: live.playerRefreshQueue,
    activity: {
      ...stats.activity,
      lastPlayerSnapshotAt: live.lastPlayerSnapshotAt,
      lastClanRefreshAt: live.lastClanRefreshAt,
    },
  };
}

/**
 * The region's coverage figures, read from the materialized row.
 *
 * Nothing on this path scans a table. A stale row is served as it stands and
 * replaced behind the reader, so the cost sits off the request path for
 * everybody rather than landing on whoever arrives at the wrong moment.
 *
 * That is what the hourly `unstable_cache` was meant to buy and could not: its
 * entry lived in the shared ISR Redis, which runs `allkeys-lru` at a 2 GiB
 * ceiling with a key cap, so it was evicted well inside its hour. Measured over
 * 55 days, the eight full-table aggregates behind it ran 1,578 times a day
 * against the 24 the window promised, for 19% of the whole database's time. A
 * row in Postgres cannot be evicted, so the window it promises is the window it
 * keeps.
 */
export async function getCoverageStats(region: Region): Promise<CoverageStats> {
  const table = coverageStatsByRegion[region];
  const [row] = await db.select().from(table).where(eq(table.id, 1)).limit(1);

  // Nothing materialized yet: a fresh database, or a region whose first run has
  // not landed. Whoever finds it empty pays for it once, and is the only reader
  // who ever can.
  // A row of another shape counts as no row at all: it predates a field this
  // build's response carries, so serving it answers 500 rather than something
  // merely old. Whoever first reaches it after a deploy pays one scan.
  const stored = row?.payload as StoredCoverageScan | undefined;
  if (!row || stored?.shapeVersion !== SHAPE_VERSION) {
    const fresh = await recomputeCoverageStats(region);
    return withLiveReadings(fresh, await readLiveReadings(region));
  }

  if (Date.now() - row.computedAt.getTime() >= STATS_TTL_MS) {
    if (await claimCoverageRefresh(region)) {
      // Deliberately not awaited: this reader is served the row already in
      // hand. A failure leaves the lease to expire rather than clearing it, so
      // the retry is paced instead of immediate.
      void recomputeCoverageStats(region).catch((err: unknown) => {
        console.error(`[coverage-stats] ${region} refresh failed:`, err);
      });
    }
  }

  const stats = reviveCoverageStats(stored, row.computedAt);
  return withLiveReadings(stats, await readLiveReadings(region));
}

/**
 * How much of a realm's player base we have actually READ, taken off the
 * materialized row as it stands.
 *
 * **It never recomputes, and that is the whole reason it exists beside
 * `getCoverageStats`.** That one awaits a full scan when it finds no row of
 * this shape, which is correct for `/coverage`, a destination page whose
 * reader came for exactly these figures and where one reader per deploy paying
 * for it is the documented trade. This feeds the first-pass notice in the
 * chrome of EVERY page of the realm, so the same behaviour would put a ~20s
 * scan in the render path of a player profile, and the live endpoint was
 * measured at 6.1s and 9.4 KB on 2026-12-25 even warm. A notice about thin
 * data must not be the slowest thing on the page.
 *
 * So an absent or older row yields null, the notice renders its sentence
 * without the figure, and the number appears once the hourly refresh that
 * `/coverage` triggers anyway has landed. Absent rather than wrong, and absent
 * rather than expensive.
 */
export async function peekPlayerCoverage(
  region: Region,
): Promise<{ withCareer: number; held: number } | null> {
  const table = coverageStatsByRegion[region];
  const [row] = await db
    .select({ payload: table.payload })
    .from(table)
    .where(eq(table.id, 1))
    .limit(1);
  const stored = row?.payload as StoredCoverageScan | undefined;
  if (!stored || typeof stored.playersWithCareer !== "number") return null;
  if (!stored.players) return null;
  return { withCareer: stored.playersWithCareer, held: stored.players };
}
