import { and, asc, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { tryAcquireLease } from "@unicum.gg/core/cron/lease";
import { db } from "@unicum.gg/core/db";
import { playersByRegion, type Player, RegionCapability, regionsWith } from "@unicum.gg/shared";
import { type QuotaRefusals, Region } from "@unicum.gg/wargaming";
import { wg } from "@unicum.gg/core/wargaming/client";
import { recordAchievements } from "@unicum.gg/core/players/achievements";
import {
  getAccountsAchievementsBatch,
  getAccountsWTRBatch,
  getPlayersInfoBatch,
  type PlayerInfo,
} from "@unicum.gg/core/wargaming/wot/accounts";
import {
  getTanksStatsBatch,
  type TankStatsWithModes,
} from "@unicum.gg/core/wargaming/wot/tanks";
import { recordCurrentSnapshot } from ".";
import { writeLogoutTimes } from "./logout-times";
import { dueAtSql } from "./refresh-policy";

// Players claimed per chunk. Sized to the account/info batch granularity (/100):
// one chunk is a single cheap account/info request that gates which players even
// need the expensive per-account tanks/stats + wtr fetches (see the change
// detector in processRegionBatch).
const FETCH_CHUNK = 100;
// Chunks processed concurrently per region. This is the pipeline: N workers each
// claim a chunk straight from the DB and run fetch -> write in a tight loop, so
// one worker's slow WG wait overlaps the others' fetches/writes instead of
// stalling the whole region. N concurrent fetches also actually use the WG budget
// (a single serial batch left ~80% of it idle). Bounded so N x WRITE_CONCURRENCY
// writers stay within the background DB pool. There is NO intermediate work queue:
// the players table + the `eu_players_due_idx` index IS the durable queue, so a
// restart loses nothing beyond the chunk a worker is mid-processing.
//
// Sized to clear the on-time backlog (EU needs ~385k refreshes/day, see
// /coverage) WITHOUT overloading Postgres. The per-player write path
// (recordCurrentSnapshot's d30 + carryForward read-backs on the 300M-row
// tank_snapshots table) is the real cost and scales super-linearly with
// concurrency: at 3 workers Postgres sat at ~31% CPU, at 8 it spiked to ~530%
// (host load 15). 4 keeps a healthy margin above the ~3-worker throughput while
// staying well under the host's 8 cores. Going higher needs that write path
// optimized first, not more workers.
// Overridable at runtime, because the ceiling this number runs into is the
// DISK's, and that one is not ours to read: the host meters IOPS, so the safe
// value changes with the plan and with whatever else the volume is doing.
//
// It was a flat 4 until 2026-09-17, sized when Postgres was the constraint. On
// 2026-09-12 the worker role split took EU from ~200 to ~800 players/minute,
// and four days later the volume started refusing sustained writes: synchronous
// 4 KiB writes fell from ~810/s to ~7/s about 50-60 MINUTES after every boot,
// Postgres piled up on LWLock/WALWrite, and the site 524'd. Proven by removing
// the load rather than by reading a counter: with the worker stopped the disk
// held 11h23 instead of collapsing within the hour.
//
// So this is a write-rate budget, not a parallelism knob. Lower it when the
// disk starts stalling; raising it past what the volume sustains buys backlog
// speed for a few days and then takes the whole site down.
const PIPELINE_CONCURRENCY = Number(process.env.PIPELINE_CONCURRENCY) || 2;
/**
 * How many WG requests a second this realm's sweep may ASK for, where that is
 * less than the limiter would allow. Absent means the tight loop below, which
 * is right wherever we hold a key of our own.
 *
 * It exists because of the one thing the 2026-12-22 survey proved about China
 * that no cadence can express. The limiter is a token bucket and two greedy
 * consumers do not split one fairly: the pipeline runs in its own process,
 * wants about 103 requests per chunk and wants them continuously, so on
 * 2026-12-10 it held the realm's documented-API bucket and the clan crons never
 * acquired a token at all. Lowering the bucket cannot fix that, because the
 * rotation needs about 0.4 rps of it and would be squeezed by the same change.
 * What fixed it in the survey was the survey's own manners: a second between
 * batches, so the bucket sat free most of the time, and the rotation finished
 * the run with zero clans past their own due date.
 *
 * So the repair is for the CONTINUOUS consumer to yield rather than for the
 * bursty one to be protected, and this is that yield. 0.25 is the survey's
 * measured shape (0.276 requests a second offered, 0.166 accepted, 39.8%
 * refused), which is what the realm's ~14,350 accepted requests a day were
 * measured AT: asking much above it buys no snapshots, since the key refuses
 * them, and spends the rotation's tokens to be told so.
 */
const SWEEP_RPS: Partial<Record<Region, number>> = {
  [Region.CN]: 0.25,
};
// Per-player write fan-out inside a chunk. Total concurrent writers is roughly
// REGIONS x PIPELINE_CONCURRENCY x WRITE_CONCURRENCY; with NA/Asia usually drained
// (only EU busy) that's ~8 x 2 = 16, within the background DB pool (writes release
// their connection between queries, so this is a peak, not a sustained hold).
const WRITE_CONCURRENCY = 2;
// Back-off when a region's due queue is momentarily empty, or after an error.
// A drained region's workers grow their idle sleep exponentially up to the cap so
// they stop hammering the DB with claim scans that find nothing.
const IDLE_SLEEP_MS = 2_000;
const MAX_IDLE_SLEEP_MS = 30_000;
const ERROR_BACKOFF_MS = 5_000;
// Re-check the leader lease this often (lease itself lasts 90s).
const LEASE_REFRESH_MS = 30_000;
// Soft-delete tunables — see schema/players.ts for the rationale.
const NULL_THRESHOLD = 3;
const SOFT_DELETE_RECHECK_MS = 30 * 24 * 60 * 60 * 1000;

// The claim runs in two orderings, split across the workers (see
// startSnapshotPipeline) so the pipeline drains the overdue backlog WITHOUT
// starving fresh players — neither ordering alone does both:
// - Active: most-recently-active first. Keeps the tight 6h/24h cadences met, so
//   the pages people actually look at stay fresh.
// - Backlog: longest-unchecked first. Drains the recent90d/dormant backlog that
//   the active ordering perpetually deprioritises. These are mostly idle
//   players, so the change detector skips ~80% of them (no tanks/stats, no
//   write) and the drain moves fast on almost no WG budget.
enum ClaimMode {
  Active = "active",
  Backlog = "backlog",
}

const SKIP_LEASE = process.env.NODE_ENV === "development";
const SKIP_CRONS = process.env.SKIP_CRONS === "true";

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

// Cached leader flag, refreshed on an interval so the N workers don't each hit
// the lease row every iteration. Only the leader instance processes; others idle.
let isLeader = SKIP_LEASE;
// Whether that gate applies at all. Mutual exclusion between pipeline processes
// is enforced by Postgres, not by this flag: `claimDuePlayers` takes its rows
// FOR UPDATE SKIP LOCKED and bumps `due_at` in the same statement, so a row
// leaves the due set the instant it is claimed, whichever process claimed it.
// The lease gate exists because this pipeline has always shared a process with
// the singleton crons, and a second copy of THOSE must never run. A process that
// runs no cron therefore opts out of the gate, which is what lets the pipeline
// scale past one saturated Node thread (it is single-threaded, so more workers
// inside one process cannot go past one core).
let leaseRequired = true;
async function refreshLease(): Promise<void> {
  if (SKIP_LEASE) return;
  try {
    isLeader = await tryAcquireLease();
  } catch {
    // Keep the last known state on a transient DB blip rather than flipping.
  }
}

export type SnapshotPipelineOptions = {
  /**
   * Gate the workers on the cron-leader lease. Leave it on for a process that
   * also runs the singleton crons. Turn it OFF only for a process dedicated to
   * the pipeline: the claim is already exclusive at the row level, so N such
   * processes share the queue safely and multiply the throughput one Node thread
   * can reach. Their DB pools must be sized as shares of the background budget
   * (`DB_BACKGROUND_POOL_MAX`), not one full budget each.
   */
  requireLease?: boolean;
};

/**
 * Continuous per-region snapshot pipeline. Instead of a cron tick that runs one
 * batch to completion (fetch, THEN write) before the next tick — which left the
 * pipeline idle during the WG wait and used a fraction of the WG budget — each
 * region runs `PIPELINE_CONCURRENCY` persistent workers. Every worker atomically
 * claims a chunk of due players (bumping `last_seen_at` under FOR UPDATE SKIP
 * LOCKED so two workers never grab the same rows), fetches + writes it, and
 * immediately claims the next. Fetches and writes overlap continuously.
 */
export function startSnapshotPipeline({
  requireLease = true,
}: SnapshotPipelineOptions = {}): void {
  if (SKIP_CRONS) {
    console.log(`[snapshot-pipeline] SKIP_CRONS=true, not starting`);
    return;
  }
  leaseRequired = requireLease;
  if (leaseRequired) {
    void refreshLease();
    setInterval(() => void refreshLease(), LEASE_REFRESH_MS);
  }
  // Throughput accounting, logged once a minute instead of per chunk (chunks now
  // complete several times a second across the pool).
  setInterval(() => {
    // Drain the client's counter every minute and HOLD what it gives until the
    // region it belongs to has a line to print it on. Read straight into the
    // line instead, the count is lost on any realm whose chunks are longer than
    // a minute: China paces one chunk over several, so the minutes in between
    // carry refusals and no `chunks > 0` to report them, and the next take
    // cleared them unseen. The drain still has to happen on a timer rather than
    // per region, since the counter is the client's and one region's take would
    // empty the others'.
    holdRefusals(wg.takeQuotaRefusals());
    for (const region of regionsWith(RegionCapability.PlayerSweep)) {
      const s = stats[region];
      if (s && s.chunks > 0) {
        // avg per-chunk fetch vs write: the split that says fetch-bound (WG/rate
        // limiter) vs write-bound (DB). e.g. "fetch 1.2s / write 45s" = write-bound.
        const fetchAvg = Math.round(s.fetchMs / s.chunks);
        const writeAvg = Math.round(s.writeMs / s.chunks);
        console.log(
          `[snapshot-pipeline-${region}] last 60s: ${s.ok} ok (${s.skipped} unchanged), ${s.failed} failed, ${s.chunks} chunks, avg/chunk fetch ${fetchAvg}ms / write ${writeAvg}ms${takeHeldRefusals(region)}`,
        );
        stats[region] = { ok: 0, failed: 0, skipped: 0, chunks: 0, fetchMs: 0, writeMs: 0 };
      }
    }
  }, 60_000);
  // Split each region's workers: half drain the backlog (longest-overdue first),
  // half keep active players fresh (most-recently-active first). Both run
  // concurrently so neither goal starves the other.
  const backlogWorkers = Math.floor(PIPELINE_CONCURRENCY / 2);
  for (const region of regionsWith(RegionCapability.PlayerSweep)) {
    for (let i = 0; i < PIPELINE_CONCURRENCY; i++) {
      const mode = i < backlogWorkers ? ClaimMode.Backlog : ClaimMode.Active;
      void regionWorker(region, i, mode);
    }
  }
  console.log(
    `[snapshot-pipeline] started: ${PIPELINE_CONCURRENCY} workers x ${regionsWith(RegionCapability.PlayerSweep).length} regions (${backlogWorkers} backlog + ${PIPELINE_CONCURRENCY - backlogWorkers} active), ${FETCH_CHUNK}/chunk, ${leaseRequired ? "leader-gated" : "unleased (dedicated process)"}`,
  );
}

// Lightweight per-region throughput accounting for the once-a-minute log above.
// `fetchMs`/`writeMs` are summed so the log can show the fetch-vs-write split —
// the direct evidence of whether we're WG/rate-limit-bound or DB-write-bound.
type RegionStat = {
  ok: number;
  failed: number;
  skipped: number;
  chunks: number;
  fetchMs: number;
  writeMs: number;
};
const stats: Record<string, RegionStat> = {};
function bump(
  region: Region,
  ok: number,
  failed: number,
  skipped: number,
  fetchMs: number,
  writeMs: number,
): void {
  const s = (stats[region] ??= {
    ok: 0,
    failed: 0,
    skipped: 0,
    chunks: 0,
    fetchMs: 0,
    writeMs: 0,
  });
  s.ok += ok;
  s.failed += failed;
  s.skipped += skipped;
  s.chunks += 1;
  s.fetchMs += fetchMs;
  s.writeMs += writeMs;
}

/**
 * Quota refusals waiting for their region's next log line, per endpoint.
 *
 * On a realm with a key of our own there are none and the line stays as it was.
 * On one reading through a shared credential a refusal is the ORDINARY answer
 * to offering more than the key will take, so the count is context rather than
 * an alarm: read beside the ok/unchanged counts it says which endpoint is
 * spending the key, which is the only thing that tells a starved rotation from
 * a sweep that is simply being paced. Nothing else can say it, because the
 * limiter paces a pool and the refusal happens one layer above it.
 */
const heldRefusals: Record<string, Record<string, number>> = {};

function holdRefusals(refusals: QuotaRefusals): void {
  for (const [key, count] of Object.entries(refusals)) {
    const split = key.indexOf("|");
    if (split < 0) continue;
    const region = key.slice(0, split);
    const path = key.slice(split + 1);
    const byPath = (heldRefusals[region] ??= {});
    byPath[path] = (byPath[path] ?? 0) + count;
  }
}

/** Render this region's held refusals and drop them. */
function takeHeldRefusals(region: Region): string {
  const mine = Object.entries(heldRefusals[region] ?? {}).sort(
    (a, b) => b[1] - a[1],
  );
  delete heldRefusals[region];
  if (mine.length === 0) return "";
  const total = mine.reduce((sum, [, count]) => sum + count, 0);
  return `, ${total} refused (${mine.map(([path, count]) => `${path} ${count}`).join(", ")})`;
}

async function regionWorker(
  region: Region,
  workerIdx: number,
  mode: ClaimMode,
): Promise<void> {
  // Persistent loop: never returns for the process lifetime. Each iteration
  // claims one chunk straight from the DB and processes it end-to-end; errors are
  // isolated so the worker self-heals. No in-memory buffer — the claim IS the
  // dequeue, so nothing is stranded in memory across a restart.
  let emptyStreak = 0;
  for (;;) {
    try {
      if (leaseRequired && !isLeader) {
        await sleep(LEASE_REFRESH_MS);
        continue;
      }
      const startedAt = Date.now();
      const rows = await claimDuePlayers(region, FETCH_CHUNK, mode);
      if (rows.length > 0) {
        const { succeeded, failed, skipped, fetchMs, writeMs, requests } =
          await processRegionBatch(region, rows);
        bump(region, succeeded, failed, skipped, fetchMs, writeMs);
        // Pay for what the chunk asked for, at the realm's own rate. The
        // budget is the REALM's, so each of its workers may ask for its share
        // of it and no more, and the debt is measured from the chunk's START,
        // so the pause is what is LEFT of the chunk's share of the second and
        // never a delay on top of a chunk that already took longer than it.
        // Read per chunk rather than hoisted, since a region with no entry has
        // to keep the tight loop.
        const budget = SWEEP_RPS[region];
        if (budget) {
          const share = budget / PIPELINE_CONCURRENCY;
          const owed = (requests / share) * 1000 - (Date.now() - startedAt);
          if (owed > 0) await sleep(owed);
        }
      }
      if (rows.length < FETCH_CHUNK) {
        // Couldn't fill a chunk => this region is caught up on its immediate
        // backlog. Back off exponentially so a nearly-drained region (NA/Asia,
        // where only a trickle of players comes due) stops hammering the DB with
        // claim scans — that polling, not the writes, was most of the Postgres
        // load there. A region with a real backlog (EU) always fills its chunk,
        // so it never backs off. Reset to a tight loop the moment a full chunk
        // reappears.
        emptyStreak += 1;
        await sleep(Math.min(IDLE_SLEEP_MS * 2 ** emptyStreak, MAX_IDLE_SLEEP_MS));
      } else {
        emptyStreak = 0;
      }
    } catch (err) {
      console.error(
        `[snapshot-pipeline-${region}] worker ${workerIdx} error:`,
        err,
      );
      await sleep(ERROR_BACKOFF_MS);
    }
  }
}

export type RefreshResult = {
  processed: number;
  succeeded: number;
  failed: number;
};

/**
 * Atomically claim up to `limit` due players for one worker.
 *
 * Adaptive cadence — see refresh-policy.ts: the cutoff is per-row from
 * `last_battle_at` (actives every few hours, dormants weeks-to-months,
 * `last_battle_at IS NULL` — discovered via clan walk, never fetched — is
 * perpetually due). ORDER BY puts unfetched first, then most-recently-active,
 * then oldest `last_seen_at` for fairness.
 *
 * The claim is a single UPDATE that bumps `last_seen_at` on the selected rows
 * under `FOR UPDATE SKIP LOCKED`, so the region's concurrent workers never grab
 * the same players. Bumping `last_seen_at` IS the claim: the row instantly drops
 * out of the "due" predicate, so there's no double-processing even before the
 * (later) snapshot write. `recordCurrentSnapshot` re-stamps it on success; the
 * null/error paths update it too. A crash between claim and write just lets those
 * players wait one cadence — acceptable, and rare.
 */
async function claimDuePlayers(
  region: Region,
  limit: number,
  mode: ClaimMode,
): Promise<Player[]> {
  const players = playersByRegion[region];
  // Skip players WG keeps returning null for, if soft-deleted within the recheck
  // window; after it the OR branch lets them back in for one retry.
  const softDeleteCutoff = new Date(Date.now() - SOFT_DELETE_RECHECK_MS);
  const where = and(
    // Sargable: range-scans due_at_idx instead of seq-scanning every row to
    // evaluate the old CASE predicate (see dueAtSql). `due_at` is kept in
    // lockstep with last_seen_at on every write below.
    sql`${players.dueAt} <= NOW()`,
    or(
      isNull(players.softDeletedAt),
      lt(players.softDeletedAt, softDeleteCutoff),
    ),
  );
  // Both orderings claim from the same due set; FOR UPDATE SKIP LOCKED keeps the
  // two worker groups from grabbing the same rows, so they naturally partition
  // into "freshest active" vs "longest overdue" without coordinating.
  // Lead the sort with due_at so the due_at index serves the WHERE *and* the
  // ORDER BY as one range scan — no seq/index walk, no top-N sort of the whole
  // table (both the old orderings forced the planner off the due_at index onto
  // a full walk; see the migration notes). Backlog drains most-overdue-first;
  // active adds a freshest-last_battle tiebreak within the (rare) rows that
  // share a due_at, keeping its bias toward fresh accounts.
  const orderBy =
    mode === ClaimMode.Backlog
      ? [asc(players.dueAt)]
      : [asc(players.dueAt), sql`${players.lastBattleAt} DESC NULLS FIRST`];
  const claimIds = db
    .select({ id: players.id })
    .from(players)
    .where(where)
    .orderBy(...orderBy)
    .limit(limit)
    .for("update", { skipLocked: true });
  return db
    .update(players)
    // Bumping last_seen_at IS the claim; due_at moves with it (one cadence out)
    // so the row drops out of the due set until it's actually processed.
    .set({ lastSeenAt: sql`NOW()`, dueAt: dueAtSql(region, players.lastBattleAt) })
    .where(inArray(players.id, claimIds))
    .returning();
}

async function processRegionBatch(
  region: Region,
  rows: Player[],
): Promise<{
  succeeded: number;
  failed: number;
  skipped: number;
  fetchMs: number;
  writeMs: number;
  /** WG requests this chunk asked for, refused ones included. */
  requests: number;
}> {
  const players = playersByRegion[region];
  const accountIds = rows.map((r) => r.accountId);

  // Phase 1a: account/info — the change detector. It is a real batch endpoint
  // (100 accounts/request, tiny payload) and carries each account's
  // last_battle_time, which advances on a battle in ANY mode (random,
  // stronghold, clan wars, ...). So if it hasn't moved past the timestamp we
  // stored, the player has played nothing since our last snapshot => no stat
  // anywhere can have changed => the expensive per-account tanks/stats fetch +
  // tank_snapshots read-back/insert would only dedup to nothing. We gate on it
  // to skip that work entirely for the (usually ~80%) idle players. (Gating on
  // statistics.all.battles instead would be wrong: that counts random battles
  // only and would miss a stronghold/CW-only session.)
  const tFetch0 = Date.now();
  const infosByAccount = await getPlayersInfoBatch(region, accountIds).catch((err) => {
    console.error(`[snapshot-pipeline-${region}] account/info batch failed:`, err);
    return new Map<number, PlayerInfo>();
  });

  // A player needs the full snapshot only if we have no baseline yet (`battles`
  // null => never snapshotted) or they played since our last snapshot
  // (last_battle_time moved past the `lastBattleAt` we stored). Null-info players
  // go through `toProcess` too, so `processOne` runs their soft-delete handling.
  // Everyone else is unchanged: nothing to fetch or write.
  const toProcess: Player[] = [];
  const unchanged: Player[] = [];
  for (const player of rows) {
    const info = infosByAccount.get(player.accountId);
    if (!info) {
      toProcess.push(player);
      continue;
    }
    const played =
      player.lastBattleAt == null ||
      info.last_battle_time * 1000 > player.lastBattleAt.getTime();
    if (player.battles == null || played) {
      toProcess.push(player);
    } else {
      unchanged.push(player);
    }
  }

  // Phase 1b: the expensive per-account fetches (tanks/stats is single-account,
  // so this is one WG request per player — the true floor), only for the players
  // whose battle count actually moved. Null-info players are excluded (they take
  // the soft-delete path, never the snapshot).
  const changedIds = toProcess
    .filter((p) => infosByAccount.has(p.accountId))
    .map((p) => p.accountId);
  // `account/achievements` batches 100 per request like `account/info`, so it
  // rides along as ONE extra request per chunk rather than one per player —
  // which is the whole reason the medal cabinet can live in Postgres instead of
  // being fetched live on every profile view.
  const [tanksByAccount, wtrByAccount, achievementsByAccount] = await Promise.all([
    changedIds.length
      ? getTanksStatsBatch(region, changedIds).catch((err) => {
          console.error(`[snapshot-pipeline-${region}] tanks/stats batch failed:`, err);
          return new Map<number, TankStatsWithModes[]>();
        })
      : new Map<number, TankStatsWithModes[]>(),
    changedIds.length
      ? getAccountsWTRBatch(region, changedIds).catch((err) => {
          console.error(`[snapshot-pipeline-${region}] wtr batch failed:`, err);
          return new Map<number, number>();
        })
      : new Map<number, number>(),
    changedIds.length
      ? getAccountsAchievementsBatch(region, changedIds).catch((err) => {
          console.error(
            `[snapshot-pipeline-${region}] achievements batch failed:`,
            err,
          );
          return new Map<number, Record<string, number>>();
        })
      : new Map<number, Record<string, number>>(),
  ]);
  const fetchMs = Date.now() - tFetch0;

  let succeeded = 0;
  let failed = 0;

  // Record one player's snapshot (or handle its WG-null / error case). Fully
  // self-contained per player so it is safe to run several at once; the counters
  // are plain increments (JS is single-threaded, so no atomicity concern between
  // awaits).
  const processOne = async (player: Player): Promise<void> => {
    const info = infosByAccount.get(player.accountId);
    if (!info) {
      // WG returned null. Bump the null counter; if we cross the threshold,
      // stamp `softDeletedAt` so we stop hammering this account for 30 days.
      // The threshold guards against transient null responses on otherwise
      // active accounts (observed empirically).
      failed += 1;
      const nextCount = (player.nullCount ?? 0) + 1;
      await db
        .update(players)
        .set({
          lastSeenAt: sql`NOW()`,
          dueAt: dueAtSql(region, players.lastBattleAt),
          nullCount: nextCount,
          softDeletedAt:
            nextCount >= NULL_THRESHOLD ? sql`NOW()` : players.softDeletedAt,
        })
        .where(eq(players.id, player.id));
      return;
    }
    const tanks = tanksByAccount.get(player.accountId) ?? [];
    // `tanks/stats` is the one call of the chunk that does not batch, so it is
    // the one a quota refusal takes down on its own: `statsBatch` settles each
    // account separately and a refused account is simply ABSENT from the map,
    // indistinguishable there from one holding no vehicles. An account whose
    // own `account/info` reports battles has vehicles by construction, so the
    // two can be told apart here, and they must be: written through, the player
    // snapshot lands with the battle count set and no garage behind it, the
    // change detector then reads `battles != null` and the account is not
    // looked at again until it next plays. On a realm that refuses two calls in
    // five that is not an edge case, it is most of a first pass arriving
    // half-written. So it counts as a failed fetch and the row goes back in the
    // queue, which is what the queues already do with a call that never
    // answered.
    //
    // An hour out rather than due again at once, which would put the row at the
    // head of a `due_at ASC` claim and spin: the key is refusing now, so asking
    // again in the same second is asking the same question. An hour leaves it
    // BEHIND the first pass's epoch rows, so the realm goes on reading accounts
    // it has never read, and well AHEAD of anything already snapshotted. It
    // costs the pass nothing either, since the budget is counted in accepted
    // requests and a refused one bought nothing to begin with.
    if (info.statistics.all.battles > 0 && tanks.length === 0) {
      failed += 1;
      await db
        .update(players)
        .set({ lastSeenAt: sql`NOW()`, dueAt: sql`NOW() + INTERVAL '1 hour'` })
        .where(eq(players.id, player.id));
      return;
    }
    try {
      const wtr = wtrByAccount.get(player.accountId) ?? null;
      // fetchMarks=false: the bulk backfill must not spend the 1 RPS/region
      // portal budget per player — that serialises snapshot writes and starves
      // on-time freshness. Marks are carried forward and refreshed on-demand.
      await recordCurrentSnapshot(region, info, wtr, tanks, false);
      // Medal cabinet. Written on the same pass as the snapshot, from the
      // batched fetch above, so it costs no extra request per player. Absent
      // from the map means the batch failed for this account: leave the
      // previous row alone rather than overwrite it with nothing.
      const medals = achievementsByAccount.get(player.accountId);
      if (medals) await recordAchievements(region, player.id, medals);
      succeeded += 1;
      // Successful fetch wipes the soft-delete state. Necessary so a
      // previously-flagged account that came back can rejoin the rotation
      // without waiting another full recheck window.
      if ((player.nullCount ?? 0) > 0 || player.softDeletedAt) {
        await db
          .update(players)
          .set({ nullCount: 0, softDeletedAt: null })
          .where(eq(players.id, player.id));
      }
    } catch (err) {
      failed += 1;
      console.error(
        `[snapshot-pipeline-${region}] snapshot insert failed for ${player.nickname}:`,
        err,
      );
      await db
        .update(players)
        .set({ lastSeenAt: sql`NOW()`, dueAt: dueAtSql(region, players.lastBattleAt) })
        .where(eq(players.id, player.id));
    }
  };

  // Bounded concurrency: `WRITE_CONCURRENCY` workers each drain a round-robin
  // slice serially. Steady N-way parallelism with no per-chunk barrier (a slow
  // player never blocks a whole chunk). Each row maps to exactly one worker, so
  // no player is processed twice.
  // Phase 2: the DB write-back (per-player recordCurrentSnapshot: read-backs on
  // the 300M-row tank_snapshots table + rating recompute + inserts), fanned out
  // over only the players that actually moved.
  const tWrite0 = Date.now();
  const lanes: Player[][] = Array.from({ length: WRITE_CONCURRENCY }, () => []);
  toProcess.forEach((player, i) => lanes[i % WRITE_CONCURRENCY].push(player));
  await Promise.all(
    lanes.map(async (lane) => {
      for (const player of lane) await processOne(player);
    }),
  );

  // Unchanged players: no new stats, so no snapshot work. `last_seen_at` was
  // already bumped by the claim, so they count as on-time. Only touch the DB to
  // clear a stale soft-delete flag now that account/info confirmed the account
  // is alive (rare — most have none).
  const toClear = unchanged.filter(
    (p) => (p.nullCount ?? 0) > 0 || p.softDeletedAt,
  );
  if (toClear.length > 0) {
    await db
      .update(players)
      .set({ nullCount: 0, softDeletedAt: null })
      .where(
        inArray(
          players.id,
          toClear.map((p) => p.id),
        ),
      );
  }
  await writeLogoutTimes(region, unchanged, infosByAccount);
  const writeMs = Date.now() - tWrite0;
  succeeded += unchanged.length;

  // One batched `account/info` gates the chunk, then the movers alone cost one
  // `tanks/stats` each (it does not batch) plus one `account/wtr` and one
  // `account/achievements` for the whole set (they do, a hundred at a time).
  // Counted rather than estimated because it is what `SWEEP_RPS` pays for.
  const requests = 1 + changedIds.length + (changedIds.length > 0 ? 2 : 0);

  return {
    succeeded,
    failed,
    skipped: unchanged.length,
    fetchMs,
    writeMs,
    requests,
  };
}

export async function refreshDuePlayersForRegion(
  region: Region,
): Promise<RefreshResult> {
  const rows = await claimDuePlayers(region, FETCH_CHUNK, ClaimMode.Active);
  if (rows.length === 0) return { processed: 0, succeeded: 0, failed: 0 };

  const { succeeded, failed } = await processRegionBatch(region, rows);
  return { processed: rows.length, succeeded, failed };
}

/**
 * Run a single chunk across all three regions in parallel. Kept for the
 * manual `/api/cron/refresh-snapshots` HTTP trigger; production background work
 * goes through the continuous per-region pipeline (`startSnapshotPipeline`).
 */
export async function refreshDuePlayers(): Promise<RefreshResult> {
  const results = await Promise.all(
    regionsWith(RegionCapability.PlayerSweep).map((region) => refreshDuePlayersForRegion(region)),
  );
  return results.reduce(
    (acc, r) => ({
      processed: acc.processed + r.processed,
      succeeded: acc.succeeded + r.succeeded,
      failed: acc.failed + r.failed,
    }),
    { processed: 0, succeeded: 0, failed: 0 },
  );
}
