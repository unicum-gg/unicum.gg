import {
  RateLimit,
  WargamingClient,
  type CacheOptions,
  type EgressConfig,
  type RateLimiterFactory,
  type RateLimiterKind,
  Region,
} from "@unicum.gg/wargaming";
import { Agent, ProxyAgent, type Dispatcher, fetch as undiciFetch } from "undici";
import { env, botHeaders } from "@unicum.gg/shared";
import { traced } from "@unicum.gg/core/lib/perf-trace";
import { getRedisClient } from "@unicum.gg/core/redis";
import { RedisCacheStore } from "./redis-cache";
import { RedisRateLimiter } from "./redis-rate-limiter";

// With Redis configured, the SDK's cache + rate-limit budget is shared across
// every web replica and the worker (one WG budget, one cache). Without it
// (local dev), the SDK falls back to per-process in-memory behaviour.
const redis = getRedisClient();
const cache: CacheOptions | undefined = redis ? { store: new RedisCacheStore(redis) } : undefined;

// Per-egress budget reserved for interactive calls; the background pipeline gets
// the rest (`bg = rps - iv`), so `iv + bg = rps` and the total rate to WG is
// unchanged (never above the per-IP G-Core budget), we only split the existing
// budget into lanes, we never add to it. A fixed reserve rather than a fraction
// of `rps`: `rps` is the region's G-Core per-IP ceiling, not its interactive
// demand, so a fraction would over-reserve the higher-ceiling regions (NA/Asia
// at 8 rps have less traffic than EU at 6). A constant lane keeps interactive
// responsive everywhere while `bg` grows with the region's ceiling. Clamped so
// `bg` keeps at least 1.
//
// Raised from 2 on 2026-09-04. The reserve is what a *visitor* can draw, and 2
// stopped being enough once crawlers began walking the long tail of player
// pages: each unseen player legitimately triggers a Wargaming refresh, so the
// interactive lane saturated on its own and page renders queued behind other
// page renders rather than behind the pipeline. The lane split was working, it
// was simply too small. Measured at 1.86 rps of EU interactive traffic against a
// 2 rps reserve, with the queue behind it reaching seventeen minutes.
//
// NA and Asia lose background lane to this (6 -> 4) and that is deliberate:
// their pipelines are nowhere near their ceilings (10 and 78 calls in the same
// fifteen minutes EU spent 1673), so the capacity was idle.
const INTERACTIVE_RESERVE_RPS = 4;

// True in the worker (its bootstrap sets `__dbContext = "background"`), false in
// the web (requests stay "request"). Read live, not at setup: it decides which
// lane a call draws from, and it is stable per process in production (the web
// runs no crons: RUN_CRONS=0). Read defensively so this module needs no global
// type wiring.
const isBackground = (): boolean =>
  (globalThis as { __dbContext?: string }).__dbContext === "background";

// The pools split into two lanes per egress, so the background snapshot pipeline
// (the heavy, steady consumer, in the worker) can never starve interactive calls
// (search, players-online, on-demand player detail, in the web). Both processes
// share one Redis, so a single FIFO token bucket let the pipeline's workers drive
// it deep negative under a backlog and every interactive call inherited the same
// wait (observed ~43s: search and the online counter timing out). Each lane is
// its own bucket; the pipeline can saturate `bg` without touching `iv`.
//
// Only the public API pool qualifies, because it is the only one a user request
// can actually land on. The portal pool is 1 rps, too small to divide. The
// stronghold pool has no interactive consumer at all, both its callers are
// worker crons, so it always draws from the background lane, and splitting it
// would idle 40% of the budget (5 rps advertised, 3 usable) against a lane
// nothing ever queues on.
const SPLIT_POOLS: ReadonlySet<RateLimiterKind> = new Set([RateLimit.Wg]);

const rateLimit: { factory: RateLimiterFactory } | undefined = redis
  ? {
      // The rate-limit key includes the egress IP when multi-egress is on, so
      // each source IP keeps its own G-Core per-IP budget (see DEFAULT_WG_RPS).
      factory: ({ region, kind, rps, egress }) => {
        const suffix = egress ? `:${egress}` : "";
        const ivRps = Math.min(INTERACTIVE_RESERVE_RPS, rps - 1);
        if (!SPLIT_POOLS.has(kind) || ivRps < 1) {
          return new RedisRateLimiter(
            redis,
            `wg:rl:${kind}:${region}${suffix}`,
            rps,
            rps,
          );
        }
        const bgRps = rps - ivRps;
        const bg = new RedisRateLimiter(
          redis,
          `wg:rl:${kind}:${region}:bg${suffix}`,
          bgRps,
          bgRps,
        );
        const iv = new RedisRateLimiter(
          redis,
          `wg:rl:${kind}:${region}:iv${suffix}`,
          ivRps,
          ivRps,
        );
        return { acquire: () => (isBackground() ? bg : iv).acquire() };
      },
    }
  : undefined;

const parseTargets = (v?: string): string[] | undefined => {
  const t = v?.split(",").map((s) => s.trim()).filter(Boolean);
  return t && t.length > 0 ? t : undefined;
};

// Optional multi-egress: spread WG traffic across our whitelisted source IPs to
// multiply the per-IP G-Core budget (each IP has its own budget; see wargaming
// DEFAULT_WG_RPS). Each WG_EGRESS_* entry is one egress path; the app round-robins
// over them and rate-limits each on its own bucket.
//
// An entry is a `apps/proxy` CONNECT proxy URL (http://<gateway>:<port>) in prod:
// binding a public source IP only works on the host, not inside our bridge
// containers, so the source-IP pinning lives in that proxy and we tunnel through
// it via a ProxyAgent. A bare IP entry is still supported (Agent `localAddress`)
// for host-network / local runs. Unset env => no egress => default behaviour.
const egressTargets: Partial<Record<Region, string[]>> = {
  [Region.EU]: parseTargets(env.WG_EGRESS_EU),
  [Region.NA]: parseTargets(env.WG_EGRESS_NA),
  [Region.ASIA]: parseTargets(env.WG_EGRESS_ASIA),
  // China was absent from this map until 2026-12-11, which is the whole reason
  // its clan rotation ran at 94% of a single lane while a second whitelisted
  // address sat right here carrying EU and Asia: `WG_EGRESS_CN` was declared in
  // env and validated at boot, read nowhere, so the realm left on the
  // container's default IP alone. It earns a lane for the reason the others do
  // and more so, 1 rps being the lowest ceiling of the five.
  //
  // What doubles is the half that BINDS the drain. A tick spends ten portal
  // calls on five clans against two documented-API batches, the portal is
  // reached with no `application_id` at all, and `RateLimit.Portal` is not in
  // HOST_WIDE_POOLS, so its bucket is replicated per lane rather than divided.
  // The documented-API half may well not follow, its ceiling being a property
  // of the shared key rather than of the address, which is the one thing here
  // that is argued rather than measured.
  //
  // Nothing per-IP is raised by this. Each lane keeps the 1 rps proved clean on
  // 2026-10-13 (15/15 at 0.5, 6 of 30 refused at a sustained 3), so this buys
  // throughput the way the WAF's own per-IP counter allows and never by asking
  // one address for more than it answered.
  [Region.CN]: parseTargets(env.WG_EGRESS_CN),
};
const dispatchers = new Map<string, Dispatcher>();
const egress: EgressConfig | undefined = Object.values(egressTargets).some((v) => v?.length)
  ? {
      ips: egressTargets,
      dispatcherFor: (target) => {
        let dispatcher = dispatchers.get(target);
        if (!dispatcher) {
          dispatcher = /^https?:\/\//.test(target)
            ? new ProxyAgent(target)
            : new Agent({ localAddress: target });
          dispatchers.set(target, dispatcher);
        }
        return dispatcher;
      },
      // Must be undici's own fetch, not Node's global one: the global fetch
      // ignores a dispatcher built by this (separately-installed) undici, so the
      // ProxyAgent/localAddress binding would silently no-op and every request
      // would collapse onto the default egress. Cast because undici's fetch types
      // don't line up exactly with the DOM `fetch` lib type (runtime identical).
      fetchImpl: undiciFetch as unknown as typeof fetch,
    }
  : undefined;

/**
 * The single Wargaming client for this app, configured with our WG
 * application ids, our identified-bot User-Agent, and our perf tracing.
 * Navigate `wg.<region>.<surface>.<resource>.<method>(...)`, e.g.
 * `wg.eu.api.wot.accounts.info({ accountId })` or `wg.region(region).portal.clans.members({ clanId })`.
 */
/**
 * Our application id per realm, empty for a realm we cannot call at all.
 *
 * Every realm's id comes from the environment, so which one a deployment uses
 * is deployment configuration rather than something written down here.
 */
const APPLICATION_IDS: Record<Region, string> = {
  [Region.EU]: env.WARGAMING_APPLICATION_ID_EU,
  [Region.NA]: env.WARGAMING_APPLICATION_ID_NA,
  [Region.ASIA]: env.WARGAMING_APPLICATION_ID_ASIA,
  [Region.CN]: env.WARGAMING_APPLICATION_ID_CN ?? "",
  [Region.RU]: "",
};

/**
 * The realms whose API budget is ours to spend freely, which is what decides
 * where catalogue data is read rather than whether a call is possible at all.
 *
 * Kept as an explicit list rather than derived from whether an id is set: the
 * two questions are different, and a realm can be perfectly callable on a
 * budget small enough that spending it on data another realm answers
 * identically would be waste.
 */
const OWN_BUDGET_REALMS: ReadonlySet<Region> = new Set([
  Region.EU,
  Region.NA,
  Region.ASIA,
]);

/**
 * Whether `region` can be called at all through the documented API.
 */
export function isApiCallable(region: Region): boolean {
  return APPLICATION_IDS[region].length > 0;
}

/**
 * The region to ask the documented API for CATALOGUE data on behalf of
 * `region`, which is `region` itself wherever we hold a key and EU otherwise.
 *
 * Only ever for data that is the same game's on every realm: a vehicle's
 * modules, its research cost, its encyclopedia entry. Those are identical
 * because the clients declare identical vehicles, checked nation by nation
 * against the Chinese one (china 91/91, ussr 230/230, japan 58/58, germany
 * 238/238), so asking EU for an IS-7's modules on behalf of CN returns the
 * answer CN would have given.
 *
 * NEVER for a player, a clan, a rating or anything else a realm owns its own
 * copy of: those are different data under the same shape, and the fallback
 * would quietly serve one realm's people as another's.
 */
export function catalogueApiRegion(region: Region): Region {
  return OWN_BUDGET_REALMS.has(region) ? region : Region.EU;
}

/**
 * Whether a PAGE VIEW may assemble a player from Wargaming on `region`, which
 * is to say fetch their whole record while a reader waits for the response.
 *
 * It is the same set as above and a different question, so it is named for the
 * question it answers: a realm with no key of its own reads the CATALOGUE
 * through Europe because the answer is identical, and it cannot borrow anything
 * for a player, who belongs to that realm alone.
 *
 * China is what this is for. It shares the public `demo` id with everybody at
 * 1 rps, and a cold assembly spends four calls on it (`account/info`, the tank
 * stats, the WTR, and the clan history through the 1 rps portal), each one
 * waiting on `limiter.acquire()` while the render it belongs to stays alive in
 * the heap. Measured on 2026-12-05: 451 of the web's 493 refusals in ten
 * minutes carried `/cn/`, 668,191 Chinese accounts are discovered against
 * 54,940 snapshotted, and the pipeline was landing 128 an hour, so the page
 * views were taking the budget from the very pass that would have made them
 * unnecessary. The web then ran its workers at the heap ceiling, where V8's
 * helper threads burned as much CPU as the main thread, which is what put the
 * Cloudflare challenge up 93% of that day.
 *
 * So the realm keeps serving what the pipeline has stored, and a reader asking
 * for an account it has not reached yet is answered "not yet" rather than made
 * to wait for a call that will be refused. See `loadPlayerDetailLive`.
 */
export function allowsColdAssembly(region: Region): boolean {
  return OWN_BUDGET_REALMS.has(region);
}

export const wg = new WargamingClient({
  applicationId: APPLICATION_IDS,
  headers: botHeaders,
  trace: traced,
  cache,
  rateLimit,
  egress,
});
