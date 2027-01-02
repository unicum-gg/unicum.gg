import { Region } from "../region";

/** A rate limiter: `acquire()` resolves once this call may proceed. */
export type WgRateLimiter = {
  acquire(): Promise<void>;
};

/** Which limiter pool a request uses, or `None` to skip rate limiting. */
export enum RateLimit {
  Wg = "wg",
  Portal = "portal",
  Stronghold = "stronghold",
  Tournaments = "tournaments",
  None = "none",
}

/** The pools a limiter can be built for: every `RateLimit` except `None`. */
export type RateLimiterKind = Exclude<RateLimit, RateLimit.None>;

/**
 * Builds a limiter for a given region/pool. Supply one via
 * `rateLimit.factory` to share the budget across processes (e.g. Redis) instead
 * of the default per-process in-memory buckets.
 */
export type RateLimiterFactory = (ctx: {
  region: Region;
  kind: RateLimiterKind;
  rps: number;
  /**
   * When set, this limiter serves one specific egress source IP, so a
   * distributed (e.g. Redis) key must include it: each IP has its own G-Core
   * per-IP budget, and lumping them under one key would defeat multi-egress.
   */
  egress?: string;
}) => WgRateLimiter;

/**
 * Token bucket, refills at `refillPerSec`, caps at `capacity`. `acquire()`
 * returns immediately if a token is available, else queues (FIFO) until one is.
 */
export class RateLimiter implements WgRateLimiter {
  private tokens: number;
  private lastRefill = Date.now();
  private queue: Array<() => void> = [];
  private interval: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly capacity: number,
    private readonly refillPerSec: number,
  ) {
    this.tokens = capacity;
  }

  acquire(): Promise<void> {
    this.refill();
    if (this.queue.length === 0 && this.tokens >= 1) {
      this.tokens -= 1;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.queue.push(resolve);
      this.startInterval();
    });
  }

  private startInterval(): void {
    if (this.interval) return;
    const intervalMs = Math.max(1, Math.ceil(1000 / this.refillPerSec));
    this.interval = setInterval(() => this.tick(), intervalMs);
  }

  private tick(): void {
    this.refill();
    while (this.tokens >= 1 && this.queue.length > 0) {
      this.tokens -= 1;
      this.queue.shift()?.();
    }
    if (this.queue.length === 0 && this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  private refill(): void {
    const now = Date.now();
    const elapsed = (now - this.lastRefill) / 1000;
    if (elapsed > 0) {
      this.tokens = Math.min(
        this.capacity,
        this.tokens + elapsed * this.refillPerSec,
      );
      this.lastRefill = now;
    }
  }
}

/**
 * The documented ceiling of a Mobile (Standalone, in the documentation)
 * application: "the number of requests sent from one IP address at the same
 * time and in general equal to 10 requests per second"
 * (developers.wargaming.net/documentation/guide/principles/). Unlike a Server
 * application's 20 rps per `application_id`, it is counted per source IP, with
 * no allow-list behind it, plus a concurrency limit the page does not quantify.
 * A caller on such a key paces at this with a bucket of one
 * (`new RateLimiter(1, STANDALONE_RPS)`), so no two requests leave together.
 */
export const STANDALONE_RPS = 10;

export type RegionRps = Record<Region, number>;

// Per-region sustainable RPS, found empirically. api.worldoftanks.* and the
// clan portals are geo-routed to G-Core CDN edges (*.fe.core.pw) from most VPS
// hosts; G-Core's WAF rate-limits well below WG's own ~20 RPS per-application
// ceiling.
//
// G-Core WAF mechanism (docs.gcore.com/waap/waap-rules/advanced-rules/advanced-rate-limiting-rules):
// a fixed-window counter, PER CLIENT IP by default ("each request is counted
// individually per IP"), that blocks the IP for a configurable duration once a
// threshold is crossed. WG's exact threshold + ban length are unpublished, so
// these numbers are empirical; a trip shows up as request TIMEOUTS (not 429),
// and WG's ban runs ~2h (see DEFAULT_PORTAL_RPS). Aggressive short retries make
// it kick in harder, so back off long (transport.ts RETRY_DELAYS_MS).
//
// The counter being per-IP is the key lever: two whitelisted egress IPs measured
// ~2x the throughput (each gets its own budget). So raise throughput by adding
// whitelisted source IPs, NOT by bumping these values, a higher *sustained*
// per-IP rate just earns the per-IP ban (a short burst won't show it).
// Overridable via client options.
//
// EU was held at 6 from May 2026, when the edge blocked us at anything near the
// documented rate. Wargaming answered our ticket on 2026-09-04 saying they had
// moved the public API to a bigger host and raised its worker count, and a probe
// from the production IP confirmed it: 6566 calls over eight minutes at the
// documented 20 rps, zero timeouts and nothing above 5s, where the old edge used
// to stop answering within minutes and stay down for two hours. 12 rather than
// the 20 we measured, to keep headroom: the threshold is unpublished, the probe
// was minutes rather than days, and a trip still costs a two-hour block.
export const DEFAULT_WG_RPS: RegionRps = {
  [Region.EU]: 12,
  [Region.NA]: 8,
  [Region.ASIA]: 8,
  // Measured 2026-10-13 and deliberately the lowest of the five: 15/15 clean
  // at 0.5 rps, 6 of 30 on a sustained 3, so roughly 1 rps. That is a property
  // of the credentials this realm is reached with rather than of the host,
  // which very probably allows a great deal more. It stays at what was actually
  // proved. NOT per-IP, unlike the others: the ceiling is the shared key's, so
  // this is the whole realm's budget and the lanes divide it rather than
  // multiplying it (`CREDENTIAL_WIDE_API_REGIONS`). What one address really
  // gets accepted moves with the hour in Beijing: 7 of 25 paced calls on a
  // 2026-12-21 evening against 10 of 10 on a 2026-12-02 morning, so the 1 here
  // is what we may OFFER and about a third of it is what comes back.
  [Region.CN]: 1,
  // Lesta blocks `application_id=demo` outright, so unlike China not even a
  // shared-key probe is possible: this is a placeholder for a realm we have no
  // key on, and the documented API is not called there at all today.
  [Region.RU]: 4,
};

// Portal WAF is stricter: ~1 RPS sustained is negri/wotclans's long-running
// empirical ceiling, and crossing the (unpublished) volume threshold bans the
// IP for ~2h. Same per-IP, block-for-duration model as DEFAULT_WG_RPS above.
export const DEFAULT_PORTAL_RPS: RegionRps = {
  [Region.EU]: 1,
  [Region.NA]: 1,
  [Region.ASIA]: 1,
  [Region.CN]: 1,
  // The portal is the ONE surface RU answers on without a key, so this bucket
  // is the real constraint there rather than a placeholder. Same 1 rps as the
  // others: it is the same portal software behind the same kind of WAF, and
  // nothing suggests Lesta is more tolerant.
  [Region.RU]: 1,
};

// The stronghold game_api host (`wgsh-*`) is NOT geo-routed through G-Core: it
// resolves straight to Wargaming (`wgsh-woteu.wargaming.net` -> 150.107.125.243,
// where `api.worldoftanks.eu` lands on `*.fe.core.pw`). So the WAF ceiling that
// caps DEFAULT_WG_RPS does not apply here, and this pool is deliberately its own
// budget rather than sharing the API one.
//
// It is still limited, not unbounded: this host used to be called with
// `RateLimit.None`, which meant no bucket AND no egress lane, so the calls left
// on the container's default IP at whatever rate the caller managed. A modest
// ceiling keeps a catch-up sweep from turning into a sustained hammer on an
// endpoint whose own limits are unpublished. Well above what the steady-state
// cadence needs (~0.4 rps for EU), so it only ever binds during a backlog drain.
//
// This is a HOST ceiling, not a per-IP one, so `regionLanes` divides it across
// the configured egress targets instead of giving each its own full budget. The
// division is what the WG API pool deliberately does not do: there, each
// whitelisted IP really does carry its own G-Core allowance, so N lanes mean N
// times the throughput. Here the limit (whatever it is) belongs to the endpoint,
// and multiplying by the number of proxies would just be a bigger hammer.
export const DEFAULT_STRONGHOLD_RPS: RegionRps = {
  [Region.EU]: 5,
  [Region.NA]: 5,
  [Region.ASIA]: 5,
  // China has its own host (`wgsh-wotcn360.wotgame.cn`), so this bucket is
  // real. Same 5 as the others: its limits are as unpublished as theirs, and
  // the steady-state cadence needs a fraction of it either way.
  [Region.CN]: 5,
  // Placeholder: the RU host is unconfirmed and the capability is off.
  [Region.RU]: 5,
};

// The tournament system (`worldoftanks.<tld>/tmsis/`) is a third service again:
// not the G-Core-fronted API, not the clan portal. It sits behind the WoT
// portal's own Cloudflare, whose thresholds are unpublished, so this is a
// deliberate walking pace rather than a measured ceiling.
//
// It is its own pool for the same reason Stronghold is: the portal budget is
// 1 rps and already fully spoken for by the clan backfill, so borrowing it would
// have made a catalogue sweep starve the clan cron (the exact coupling the
// stronghold cron was pulled out of). The tournament catalogue is small and
// almost entirely immutable, a finished bracket never changes again, so even 3
// rps only ever binds during the initial backfill.
//
// Host-wide rather than per-IP (see HOST_WIDE_POOLS): the limit here belongs to
// Cloudflare in front of one host we also fetch player marks from, so spreading
// over egress lanes would only multiply the hammer on a service whose tolerance
// we cannot measure, and a block would take the profile marks down with it.
export const DEFAULT_TOURNAMENTS_RPS: RegionRps = {
  [Region.EU]: 3,
  [Region.NA]: 3,
  [Region.ASIA]: 3,
  [Region.CN]: 3,
  [Region.RU]: 3,
};

/** Pools whose ceiling belongs to the endpoint rather than to each source IP,
 * so it is split across egress lanes rather than replicated per lane. */
const HOST_WIDE_POOLS: ReadonlySet<RateLimiterKind> = new Set([
  RateLimit.Stronghold,
  RateLimit.Tournaments,
]);

/**
 * The realms whose DOCUMENTED-API ceiling belongs to the `application_id`
 * rather than to each source IP.
 *
 * It is measured, not assumed, and it is the opposite of what holds everywhere
 * else: the other realms are capped by the G-Core WAF, which bans by address,
 * so a second whitelisted IP there really is a second budget. China is reached
 * with a key shared with everybody, and on 2026-12-13 it answered
 * `REQUEST_LIMIT_EXCEEDED` with **`field: application_id`** on `account/info`,
 * on the achievements batch and on `tanks/stats` alike, within minutes of a
 * sweep starting, while the clan rotation's own calls were refused in the same
 * breath. A budget named after the credential cannot be multiplied by leaving
 * from somewhere else.
 *
 * Which is exactly what this list repairs: the realm's second egress lane
 * landed on 2026-12-11 and this pool was per-IP, so each lane was granted a
 * full 1 rps and the limiter offered **2 rps against a key measured at about
 * 0.3 accepted calls a second** (25 paced `tanks/stats` calls on 2026-12-21,
 * one a second from one address: 7 answered, 18 refused). The sweep that was
 * switched on two days after the lane therefore ran at twice the ceiling, and
 * the pacing was blamed on the pipeline. Shared out, the same two lanes offer
 * what one key is worth and the egress keeps its other purpose, which is being
 * whitelisted rather than being fast.
 */
const CREDENTIAL_WIDE_API_REGIONS: ReadonlySet<Region> = new Set([Region.CN]);

/**
 * Whether a pool's ceiling is SHARED across our egress lanes rather than
 * granted to each of them.
 *
 * Two different owners end at the same arithmetic: a host-wide limit belongs to
 * the service in front of the endpoint, a credential-wide one to the key we
 * send, and neither cares which address the call left from. Only a per-IP
 * ceiling multiplies.
 */
function isSharedCeiling(kind: RateLimiterKind, region: Region): boolean {
  if (HOST_WIDE_POOLS.has(kind)) return true;
  return kind === RateLimit.Wg && CREDENTIAL_WIDE_API_REGIONS.has(region);
}

/**
 * One limiter per region, keyed off the given RPS map (burst = rps). Uses
 * `factory` when provided (shared/distributed limiter), else in-memory buckets.
 */
export function regionLimiters(
  rps: RegionRps,
  kind: RateLimiterKind,
  factory?: RateLimiterFactory,
): Record<Region, WgRateLimiter> {
  const make = (region: Region): WgRateLimiter =>
    factory ? factory({ region, kind, rps: rps[region] }) : new RateLimiter(rps[region], rps[region]);
  return {
    [Region.EU]: make(Region.EU),
    [Region.NA]: make(Region.NA),
    [Region.ASIA]: make(Region.ASIA),
    [Region.CN]: make(Region.CN),
    [Region.RU]: make(Region.RU),
  };
}

/**
 * Spread WG traffic across several source IPs to multiply the per-IP G-Core
 * budget (see DEFAULT_WG_RPS): each IP has its own rate-limiter bucket, and the
 * socket is bound to it via `dispatcherFor`. Kept fully injectable so this
 * package stays runtime-neutral (the app supplies the IP list + a dispatcher
 * factory + the matching fetch, e.g. an undici Agent bound via `localAddress`
 * plus undici's own `fetch`).
 */
export type EgressConfig = {
  /** Egress targets per region, round-robined over. Each is an opaque string the
   * app maps to a dispatcher (e.g. a proxy URL or a source IP); the transport
   * only round-robins and rate-limits per entry, it never parses them. */
  ips?: Partial<Record<Region, string[]>>;
  /** Builds a fetch `dispatcher` for one egress target (e.g. a ProxyAgent for a
   * proxy URL, or an Agent bound to a source IP). Typed `unknown` to avoid
   * depending on undici here; passed straight to `fetchImpl`. */
  dispatcherFor: (target: string) => unknown;
  /**
   * The fetch implementation paired with `dispatcherFor`. Required for the
   * source-IP binding to actually take effect: Node's global fetch silently
   * IGNORES a `dispatcher` created by a separately-installed undici (instance
   * mismatch), so the app must pass undici's own `fetch` here so the two match.
   * Defaults to global fetch (fine only when no dispatcher is used).
   */
  fetchImpl?: typeof fetch;
};

/** One egress path for a region: a rate-limiter bucket plus an optional
 * source-IP dispatcher. A region with no egress config has a single lane with
 * no dispatcher, i.e. the default single-IP behavior. */
export type Lane = { limiter: WgRateLimiter; dispatcher?: unknown };

/**
 * Per region, the egress lanes to round-robin over: one lane per configured
 * source IP (each with its own IP-keyed limiter), or a single default lane when
 * no egress is set for that region.
 */
export function regionLanes(
  rps: RegionRps,
  kind: RateLimiterKind,
  factory?: RateLimiterFactory,
  egress?: EgressConfig,
): Record<Region, Lane[]> {
  const bucket = (region: Region, lanes: number, ip?: string): WgRateLimiter => {
    // A shared ceiling is divided out; a per-IP one is granted to each lane.
    const share = isSharedCeiling(kind, region) ? rps[region] / lanes : rps[region];
    return factory
      ? factory({ region, kind, rps: share, egress: ip })
      : new RateLimiter(share, share);
  };
  const make = (region: Region): Lane[] => {
    const ips = egress?.ips?.[region]?.filter(Boolean);
    if (ips && ips.length > 0) {
      return ips.map((ip) => ({
        limiter: bucket(region, ips.length, ip),
        dispatcher: egress!.dispatcherFor(ip),
      }));
    }
    return [{ limiter: bucket(region, 1) }];
  };
  return {
    [Region.EU]: make(Region.EU),
    [Region.NA]: make(Region.NA),
    [Region.ASIA]: make(Region.ASIA),
    [Region.CN]: make(Region.CN),
    [Region.RU]: make(Region.RU),
  };
}
