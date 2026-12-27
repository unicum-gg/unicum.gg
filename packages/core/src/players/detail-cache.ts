import type { Region } from "@unicum.gg/wargaming";
import { getRedisClient } from "@unicum.gg/core/redis";
import { startDetached, type DetachedWork } from "@unicum.gg/core/lib/detached";
import { currentTrace, runWithTrace } from "@unicum.gg/core/lib/perf-trace";

/**
 * Short-TTL Redis cache of the fully-serialized player-detail JSON response.
 *
 * Why: link-following crawlers re-hit a small set of player pages continuously
 * across all regions, and the detail endpoint has no payload cache — every hit
 * replays the whole query set (player CTE + name-history + tank `DISTINCT ON`
 * over all history + subscription + clan history) and decodes hundreds of wide
 * rows on the single render thread. Measured in prod: that flood alone pins the
 * web JS thread at ~1.2 cores with essentially no real traffic.
 *
 * An hour, and the length is the point rather than an accident. It was sixty
 * seconds, chosen when the TTL was the only thing bounding staleness; the bust
 * below has since made it a pure safety net, and sixty seconds of it turned out
 * to be the difference between a reader being served and being handed an error.
 * Measured on 2026-10-27, a crawl asked for about 113 DISTINCT players a second
 * against a machine that can assemble five or six, so whatever is not cached is
 * refused, and at sixty seconds the cache held about eight hundred players at a
 * time. Nothing about a ceiling fixes a shortfall that size: raised, every
 * assembly slows until they all pass their deadline and none is ever published,
 * and lowered, they publish briskly while almost every caller is turned away.
 * The cache is the only part of this that can hold more than the machine can
 * make, so it is the part that was too small. An hour of the same five or six a
 * second covers about twenty thousand players, and every hit it serves is a
 * thread freed to assemble somebody else.
 *
 * Staleness does not grow with it, which is the reason this is safe rather than
 * a trade: the entry is dropped the moment a fresh snapshot lands, so what a
 * long TTL extends is only how long we keep a payload for a player who has not
 * played since. The one thing it does cost is a player whose data changed
 * through a path that does not commit a snapshot, who now waits up to an hour
 * instead of a minute.
 *
 * The TTL is only a safety net. Freshness comes from {@link bustPlayerDetailCache},
 * called wherever a fresh snapshot is committed (`recordCurrentSnapshot`), so a
 * completed refresh — background pipeline, on-demand cron, or cold-DB live fetch
 * — makes the new data visible on the very next request instead of after expiry.
 * That fires on the same event as the LiveSync publish, so the cache and the SSE
 * push stay in lockstep.
 */
export const PLAYER_DETAIL_TTL_SECONDS = Number(
  process.env.PLAYER_DETAIL_TTL_SECONDS || 3600,
);

function key(region: Region, nickname: string): string {
  return `pdetail:${region}:${nickname.toLowerCase()}`;
}

/** Cached JSON body for this (region, nickname), or null on miss / no Redis. The
 * payload is metric-agnostic, so there is a single entry per player. */
export async function getCachedPlayerDetailJson(
  region: Region,
  nickname: string,
): Promise<string | null> {
  // Dev-only escape hatch for the endpoint speed bench: force a miss so the
  // handler actually assembles the payload (measuring its real cost with the
  // sub-caches still warm), instead of returning a cache hit. Never set in prod.
  if (process.env.PERF_BYPASS_PAYLOAD_CACHE === "1") return null;
  const redis = getRedisClient();
  if (!redis) return null;
  try {
    return await redis.get(key(region, nickname));
  } catch {
    return null; // fail open: a Redis blip degrades to "no cache", never an error
  }
}

/** Store the serialized detail JSON. Best-effort. */
export async function setCachedPlayerDetailJson(
  region: Region,
  nickname: string,
  json: string,
): Promise<void> {
  const redis = getRedisClient();
  if (!redis) return;
  try {
    await redis.set(
      key(region, nickname),
      json,
      "EX",
      PLAYER_DETAIL_TTL_SECONDS,
    );
  } catch {
    // ignore — caching is best-effort
  }
}

/**
 * Invalidate a player's cached detail. Call this whenever a fresh snapshot is
 * committed so a refresh becomes visible immediately. Fire-and-forget and
 * fail-open: a delete failure just leaves the (TTL-bounded) stale entry.
 */
export function bustPlayerDetailCache(region: Region, nickname: string): void {
  const redis = getRedisClient();
  if (!redis) return;
  void redis.del(key(region, nickname)).catch(() => {});
}

/**
 * Assemblies running in THIS process, keyed exactly as the cache above is.
 *
 * WHY. `withDeadline` bounds how long a caller waits and deliberately does not
 * cancel the work, which is right: the assembly records what it fetched, so the
 * retry it invites lands on warm data. What was missing is that nothing joined
 * those retries to the assembly already running, and nothing published its
 * payload once every caller had walked away. Both halves failed together on
 * 2026-10-27, and the shape is worth keeping because it is self-amplifying.
 *
 * Measured over five minutes of the incident: 13,651 `still_loading` answers,
 * 45 a second, against 13,421 completed assemblies whose median was 30,125 ms,
 * which is the deadline to the millisecond. So essentially every request gave
 * up, answered 503 with `retry-after: 5`, and the client came back five seconds
 * later to start a SECOND assembly of the same player, then a third. Each one
 * kept running and kept holding its payload, so the orphans accrued at the rate
 * of the retries and never at the rate anything drained them. Worker RSS grew
 * about 10 MiB a second, PM2 killed each worker at its 3,400 MiB threshold
 * every three and a half minutes, and a restarted worker is cold, which made
 * the next death arrive sooner.
 *
 * The second half is what kept it from ever recovering. The payload cache was
 * written by the HANDLER, so an assembly that outran the deadline had its
 * result discarded by the one piece of code that would have published it: the
 * work was done, nobody stored it, and the next request assembled it again. A
 * 60-second cache in front of a 90-second assembly is a cache that can never
 * hold anything.
 *
 * So the assembly is now shared and publishes itself. A second caller for a
 * player already being assembled attaches to it instead of starting another,
 * and the payload reaches Redis when the work lands rather than when a caller
 * is still there to receive it. The dedup is per process, so a cluster of N
 * workers can still run N assemblies of one player: that is a ceiling where
 * there was none, and the published payload closes the rest, since the next
 * request finds it warm whichever worker it reaches.
 *
 * What that fix did NOT do is stop an abandoned caller holding its request,
 * and on 2026-12-27 the same shape came back one layer down: 4.5
 * `still_loading` answers a second, 30% of this endpoint's traffic, each
 * leaving a suspended assembly that kept the whole request reachable through
 * Next's async store. A worker held 167 live requests at three minutes old and
 * 2,144 at forty-seven, every one of them already complete, which is most of a
 * 1,278 MiB heap. `@unicum.gg/core/lib/detached` carries the measurements and
 * the repair: the assembly is started outside the request's context and the
 * waiters unsubscribe, so walking away now actually lets go.
 */
const inFlight = new Map<string, DetachedWork<unknown>>();

/**
 * How many DIFFERENT players one process will assemble at a time.
 *
 * Sharing the assembly stopped the orphans multiplying, and left the other half
 * of 2026-10-27 untouched: nothing bounded how many distinct players were being
 * assembled at once. At about eight new players a second against assemblies
 * that outlive their own deadline, roughly six hundred ran in parallel over
 * five render threads, so each one took sixty to ninety seconds to do two and a
 * half seconds of work, every caller timed out, and the payload cache behind
 * them could never fill because nothing ever finished. Adding threads does not
 * touch that: measured on the night, going from three workers to five raised
 * throughput by about forty per cent, took the host from seven idle cores to
 * none, and left the share of callers hitting the deadline at ninety-three per
 * cent exactly where it was.
 *
 * An assembly is about 1.8s of database time and half a second of CPU, so a
 * handful in flight per thread is enough to keep one busy through its waits,
 * and anything past that buys nothing and costs memory. Sixteen is that handful
 * with room to spare: it holds throughput near seven assemblies a second per
 * process, above what the traffic needs, while capping what a worker can be
 * holding at sixteen payloads instead of a queue with no end.
 *
 * What overflow gets is the answer it was already getting, a 503 asking it to
 * come back, except in a millisecond rather than after a thirty second wait
 * that ends the same way. Nobody is turned away who would otherwise have been
 * served: this is the queue refusing to grow past the point where growing it
 * makes everybody slower, which is what turned a busy night into an outage.
 */
const MAX_CONCURRENT_ASSEMBLIES = Number(
  process.env.PLAYER_ASSEMBLY_CONCURRENCY || 40,
);

/**
 * How long a refused caller waits for a slot before being turned away.
 *
 * A refusal is cheap for the server and expensive for the reader: the SDK
 * raises a non-2xx as an error, so a page whose detail call is refused renders
 * a 500 rather than a slow page. Measured on the night this was written, with
 * the ceiling at sixteen, two requests for the SAME player seconds apart came
 * back 500 and 200: whoever asked while the slots were full simply lost, and
 * nothing about them said they deserved to.
 *
 * So a refused caller waits for a slot instead of being refused outright. What
 * it holds while it waits is a connection and a closure, never an assembly,
 * which is the whole difference: six hundred waiters cost nothing measurable,
 * where six hundred assemblies are what took the site down. That sentence was
 * written as a design intent and only became true on 2026-12-27: until the
 * assemblies were detached, a waiter held its entire request too, which is the
 * fuel the heap ran on. Three seconds is
 * well inside the thirty the caller would otherwise have spent, and the cache
 * is re-read first, since the player may have been published by another process
 * while this one was full.
 */
const ADMISSION_WAIT_MS = 3_000;
const ADMISSION_POLL_MS = 100;

/** Returned instead of starting an assembly when this process is already full. */
export const ASSEMBLY_REFUSED = Symbol("assembly-refused");

/**
 * Assemble a player's detail at most once per process at a time, publishing the
 * serialized payload to the shared cache as soon as it lands.
 *
 * `serialize` returns null for a result that must not be cached (an unknown or
 * locked account), and its string is handed back so the caller that is still
 * waiting does not serialize the same payload a second time.
 *
 * Answers {@link ASSEMBLY_REFUSED} when this process already holds
 * {@link MAX_CONCURRENT_ASSEMBLIES} different players and this is one more.
 */
export function assemblePlayerDetailOnce<T>(
  region: Region,
  nickname: string,
  assemble: () => Promise<T>,
  serialize: (result: T) => string | null,
): DetachedWork<{ result: T; json: string | null }> | typeof ASSEMBLY_REFUSED {
  const cacheKey = key(region, nickname);
  const pending = inFlight.get(cacheKey) as
    DetachedWork<{ result: T; json: string | null }> | undefined;
  // Joining one already running is always allowed: it costs nothing and is the
  // whole point of sharing them. Only a NEW player is held against the ceiling.
  if (pending) return pending;
  if (inFlight.size >= MAX_CONCURRENT_ASSEMBLIES) return ASSEMBLY_REFUSED;

  // Detaching sheds EVERY async context, the performance trace's included, so
  // the assembly's own spans stopped reaching the log the day this shipped: a
  // request that used to report `db loadPlayerInitialData`, `tankRows` and the
  // rest came back carrying one span for the whole wait, which is the number
  // that was already known. The trace is carried back in by hand here, and it
  // is safe to: a `PerfTrace` holds span names, durations and a CPU reading,
  // and nothing of the request, so re-entering it cannot restore the retention
  // the detachment exists to end.
  //
  // Taken from the caller that STARTS the assembly. A second caller joining it
  // records the wait alone, which is honest: the work is the first one's.
  const trace = currentTrace();
  // Every link of the chain is built INSIDE `startDetached`, deliberately: the
  // publication and the bookkeeping attach themselves to the assembly, so one
  // of them created out here would pull the request back in and undo the whole
  // thing (measured, see `@unicum.gg/core/lib/detached`).
  const work = startDetached(() => {
    const run = () =>
      assemble()
        .then((result) => {
          const json = serialize(result);
          if (json !== null) {
            void setCachedPlayerDetailJson(region, nickname, json);
          }
          return { result, json };
        })
        .finally(() => {
          inFlight.delete(cacheKey);
        });
    return trace ? runWithTrace(trace, run) : run();
  });

  inFlight.set(cacheKey, work);
  return work;
}

/**
 * Resolves true once this process has room to assemble another player, or false
 * if it still has none after {@link ADMISSION_WAIT_MS}.
 *
 * Polled rather than notified: a slot frees on a promise settling somewhere
 * else entirely, and a hundred milliseconds of latency on a wait that exists to
 * replace a thirty second one does not justify wiring a notifier through it.
 */
export async function waitForAssemblySlot(): Promise<boolean> {
  const until = Date.now() + ADMISSION_WAIT_MS;
  while (Date.now() < until) {
    if (inFlight.size < MAX_CONCURRENT_ASSEMBLIES) return true;
    await new Promise((r) => setTimeout(r, ADMISSION_POLL_MS));
  }
  return inFlight.size < MAX_CONCURRENT_ASSEMBLIES;
}
