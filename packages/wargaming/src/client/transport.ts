import { Region, REGION_API_HOST, REGION_PORTAL_HOST } from "../region";
import type { WgLanguage } from "../language";
import {
  type RateLimiterFactory,
  type RateLimiterKind,
  type RegionRps,
  type Lane,
  type EgressConfig,
  RateLimit,
  DEFAULT_WG_RPS,
  DEFAULT_PORTAL_RPS,
  DEFAULT_STRONGHOLD_RPS,
  DEFAULT_TOURNAMENTS_RPS,
  regionLanes,
} from "./rate-limiter";
import { CacheManager, type CacheOptions } from "./cache/manager";

// `dispatcher` is an undici extension to fetch's RequestInit (not in the DOM
// lib types), so we widen the init when binding a request to an egress lane.
type FetchInit = RequestInit & { dispatcher?: unknown };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/**
 * Default cache TTLs for the handful of essentially-static WG endpoints, keyed
 * by path prefix. Everything else (player/clan/live data) is never cached so
 * the app's DB-backed freshness model stays authoritative. Overridable per call
 * via `wgFetch`'s `cache` option.
 */
const STATIC_CACHE_TTL: ReadonlyArray<readonly [string, number]> = [
  ["/wot/encyclopedia/", 6 * HOUR],
  ["/wot/clans/glossary/", 24 * HOUR],
  ["/wot/ratings/types/", 24 * HOUR],
  ["/wot/clanratings/types/", 24 * HOUR],
];

function defaultCacheTtl(path: string): number {
  for (const [prefix, ttl] of STATIC_CACHE_TTL) {
    if (path.startsWith(prefix)) return ttl;
  }
  return 0;
}

// Egress request counter, keyed `api:<region>` / `portal:<region>`. Incremented
// in `#pickLane`, which every real network attempt passes through exactly once
// (cache hits short-circuit before it), so this is the true count of requests
// leaving for WG, including retries, across every consumer sharing the client.
// The proxy can't see this (CONNECT tunnels are opaque TLS), so it's the only
// place the real per-region req/s is observable. Drain + log it on a heartbeat.
const wgRequestCounts: Record<string, number> = {};

// Counter prefix per lane pool. Short names because they are read on a
// heartbeat line, and `api` rather than `wg` because that is what the log has
// always called it.
const LANE_COUNTER_NAME: Record<RateLimiterKind, string> = {
  [RateLimit.Wg]: "api",
  [RateLimit.Portal]: "portal",
  [RateLimit.Stronghold]: "stronghold",
  [RateLimit.Tournaments]: "tournaments",
};

/** Read and reset the per-region/lane egress request counts since the last drain. */
export function drainWgRequestCounts(): Record<string, number> {
  const snapshot = { ...wgRequestCounts };
  for (const key of Object.keys(wgRequestCounts)) wgRequestCounts[key] = 0;
  return snapshot;
}

export type WargamingClientOptions = {
  /** WG `application_id` per region, a map or a resolver. */
  applicationId: Partial<Record<Region, string>> | ((region: Region) => string);
  /**
   * Default localization applied to every API call (the `language` param).
   * Overridable per call. Like `application_id`, set it once here instead of
   * threading it through every method.
   */
  language?: WgLanguage;
  /** Extra headers per request (e.g. an identified-bot User-Agent + contact). */
  headers?: (region: Region) => Record<string, string>;
  /** Optional tracing wrapper (e.g. perf timing). Defaults to passthrough. */
  trace?: <T>(label: string, fn: () => Promise<T>) => Promise<T>;
  /**
   * Override the per-region request-per-second caps, and/or supply a `factory`
   * to build shared/distributed limiters (e.g. Redis) instead of the default
   * per-process in-memory buckets, required to keep one WG budget across
   * multiple app instances.
   */
  rateLimit?: {
    wg?: Partial<RegionRps>;
    portal?: Partial<RegionRps>;
    stronghold?: Partial<RegionRps>;
    tournaments?: Partial<RegionRps>;
    factory?: RateLimiterFactory;
  };
  /**
   * Spread WG API + portal traffic across multiple source IPs to multiply the
   * per-IP G-Core budget (see rate-limiter DEFAULT_WG_RPS). Requests round-robin
   * over the region's IPs, each bound to its own socket and rate-limited on its
   * own bucket. Omit for the default single-egress behavior.
   */
  egress?: EgressConfig;
  /** Response caching for static endpoints (encyclopedia, glossaries, …). */
  cache?: CacheOptions;
};

export class WargamingApiError extends Error {
  constructor(
    public readonly code: string,
    public readonly field?: string,
  ) {
    super(`Wargaming API error: ${code}${field ? ` (${field})` : ""}`);
    this.name = "WargamingApiError";
  }
}

/**
 * A non-2xx HTTP response, carrying the status so callers can branch on it.
 *
 * The status matters beyond retry policy: on some endpoints a 404 is a real
 * answer rather than a failure (the stronghold host answers 404 for a clan that
 * has no Stronghold), and a caller that cannot tell 404 from "the host is down"
 * can only swallow both.
 */
export class WargamingHttpError extends Error {
  constructor(
    public readonly status: number,
    statusText: string,
    public readonly path: string,
  ) {
    super(`HTTP ${status}: ${statusText} on ${path}`);
    this.name = "WargamingHttpError";
  }
}

/**
 * Throw for a non-2xx, releasing the response body first.
 *
 * A `Response` whose body is never read holds the bytes already buffered for it
 * until the collector gets round to it, and on this transport a non-2xx is the
 * ORDINARY path rather than the failing one: the stronghold host answers 404 for
 * a clan with no Stronghold and most clans have none, so a sweep produces them
 * continuously. Cancelling is the right release rather than reading: the bytes
 * are not wanted, and the status and path are all the error carries.
 *
 * Every non-2xx goes through here so none of the call sites can be the one that
 * forgets. `body` is null on a 204 or 304, and a cancel that rejects is
 * swallowed because failing to free memory must not replace the HTTP error the
 * caller has to see.
 */
async function throwHttp(res: Response, pathname: string): Promise<never> {
  await res.body?.cancel().catch(() => {});
  throw new WargamingHttpError(res.status, res.statusText, pathname);
}

/**
 * Quota refusals keyed `<region>|<path>`, the shape `Transport.quotaRefusals`
 * answers in. A flat string key rather than a nested record because the reader
 * is a log line or an alert body, and both want one list to sort.
 */
export type QuotaRefusals = Record<string, number>;

type WgEnvelope<T> =
  | { status: "ok"; data: T; meta?: { count: number } }
  | { status: "error"; error: { code: number; message: string; field?: string; value?: string } };

/**
 * The WG error codes worth another attempt.
 *
 * `REQUEST_LIMIT_EXCEEDED` is deliberately NOT one of them, which reads as the
 * opposite of a retry policy and is the point: the code says "you are over your
 * application id's budget", and spending five more of that budget cannot make it
 * true that you are under it. It is worse than useless here, because
 * `limiter.acquire()` sits INSIDE the retry closure, so every attempt reserves
 * another token: one refused call takes six reservations from the very bucket
 * that refused it, which deepens the queue that made the call slow in the first
 * place.
 *
 * Measured on China, 2026-12-02, where the realm shares the `demo` id with
 * everybody and the pool is 1 rps: 192 refusals in twenty minutes at six
 * attempts each is 1,152 reservations against the 1,200 a 1 rps bucket produces
 * in that time, so the refused calls alone consumed the whole realm's budget.
 * Its clan drain completed ZERO ticks in that window while NA and Asia completed
 * 1,201 each, and one snapshot chunk took 1,640,233ms against Europe's 4,410ms.
 *
 * Pacing is the limiter's job. A refusal that survives it is a fact about the
 * key's budget rather than a blip, so it belongs to the caller: the pipelines
 * log it and move on, and the queues keep their row for the next pass.
 *
 * The HTTP 429 in `isRetriable` below is deliberately left alone. WG answers a
 * quota refusal inside a 200 envelope, so a real 429 comes from a CDN in front
 * of a host rather than from the application id's budget.
 */
const RETRIABLE_WG_CODES = new Set(["SOURCE_NOT_AVAILABLE"]);
/** What WG calls being over the application id's budget. */
export const QUOTA_REFUSAL_CODE = "REQUEST_LIMIT_EXCEEDED";
const RETRIABLE_NODE_ERROR_CODES = new Set([
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "ECONNREFUSED",
  "EAI_AGAIN",
]);

function isRetriable(err: unknown): boolean {
  if (err instanceof WargamingApiError) return RETRIABLE_WG_CODES.has(err.code);
  if (err instanceof WargamingHttpError) {
    return err.status >= 500 || err.status === 408 || err.status === 429;
  }
  if (err instanceof Error) {
    if (err.name === "TimeoutError" || err.name === "AbortError") return true;
    if (err.message.includes("fetch failed")) return true;
    const cause = (err as Error & { cause?: unknown }).cause;
    if (
      cause &&
      typeof cause === "object" &&
      "code" in cause &&
      typeof cause.code === "string" &&
      RETRIABLE_NODE_ERROR_CODES.has(cause.code)
    ) {
      return true;
    }
  }
  return false;
}

function isTimeoutError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.name === "TimeoutError" ||
      err.name === "AbortError" ||
      (err as Error & { cause?: { code?: string } }).cause?.code ===
        "UND_ERR_CONNECT_TIMEOUT")
  );
}

// Both api.worldoftanks.* and *.wargaming.net sit behind G-Core CDN. i*i*2
// backoff is the proven-safe pattern (short linear retries make the WAF kick
// in harder). ~110s across 5 retries. (G-Core WAF mechanism + the empirical
// per-IP RPS ceilings: see rate-limiter.ts DEFAULT_WG_RPS.)
const RETRY_DELAYS_MS = [2_000, 8_000, 18_000, 32_000, 50_000] as const;
const FETCH_TIMEOUT_MS = 30_000;

/**
 * Per-client transport: holds the config (app ids, headers, tracing) and the
 * per-region rate limiters, and exposes the fetch primitives every resource
 * uses. Nothing here is global, two clients are fully independent.
 */
export class Transport {
  readonly #quotaRefusals = new Map<string, number>();
  readonly #appId: (region: Region) => string;
  readonly #language?: WgLanguage;
  readonly #headers?: (region: Region) => Record<string, string>;
  readonly #trace?: <T>(label: string, fn: () => Promise<T>) => Promise<T>;
  // The fetch used for every request. When egress is configured this is the
  // app's undici `fetch`, paired with the lane dispatchers (Node's global fetch
  // silently ignores a foreign-undici dispatcher). Else it's the global fetch.
  readonly #fetch: typeof fetch;
  // Per region, the egress lanes to round-robin over (one per source IP, or a
  // single default lane with no dispatcher when egress is unset).
  readonly #lanes: Record<RateLimiterKind, Record<Region, Lane[]>>;
  readonly #cursors: Record<RateLimiterKind, Record<Region, number>> = {
    [RateLimit.Wg]: { [Region.EU]: 0, [Region.NA]: 0, [Region.ASIA]: 0, [Region.CN]: 0, [Region.RU]: 0 },
    [RateLimit.Portal]: { [Region.EU]: 0, [Region.NA]: 0, [Region.ASIA]: 0, [Region.CN]: 0, [Region.RU]: 0 },
    [RateLimit.Stronghold]: { [Region.EU]: 0, [Region.NA]: 0, [Region.ASIA]: 0, [Region.CN]: 0, [Region.RU]: 0 },
    [RateLimit.Tournaments]: { [Region.EU]: 0, [Region.NA]: 0, [Region.ASIA]: 0, [Region.CN]: 0, [Region.RU]: 0 },
  };
  readonly #cache?: CacheManager;

  constructor(opts: WargamingClientOptions) {
    const appId = opts.applicationId;
    this.#appId =
      typeof appId === "function"
        ? appId
        : (region) => {
            const id = appId[region];
            if (!id) throw new Error(`No Wargaming application_id for region "${region}"`);
            return id;
          };
    this.#language = opts.language;
    this.#headers = opts.headers;
    this.#trace = opts.trace;
    this.#fetch = opts.egress?.fetchImpl ?? globalThis.fetch;
    const limiterFactory = opts.rateLimit?.factory;
    this.#lanes = {
      [RateLimit.Wg]: regionLanes(
        { ...DEFAULT_WG_RPS, ...opts.rateLimit?.wg },
        RateLimit.Wg,
        limiterFactory,
        opts.egress,
      ),
      [RateLimit.Portal]: regionLanes(
        { ...DEFAULT_PORTAL_RPS, ...opts.rateLimit?.portal },
        RateLimit.Portal,
        limiterFactory,
        opts.egress,
      ),
      [RateLimit.Stronghold]: regionLanes(
        { ...DEFAULT_STRONGHOLD_RPS, ...opts.rateLimit?.stronghold },
        RateLimit.Stronghold,
        limiterFactory,
        opts.egress,
      ),
      [RateLimit.Tournaments]: regionLanes(
        { ...DEFAULT_TOURNAMENTS_RPS, ...opts.rateLimit?.tournaments },
        RateLimit.Tournaments,
        limiterFactory,
        opts.egress,
      ),
    };
    if (opts.cache?.enabled ?? true) {
      this.#cache = new CacheManager({ store: opts.cache?.store, maxSize: opts.cache?.maxSize });
    }
  }

  /** Empty the response cache. */
  clearCache(): Promise<void> {
    return this.#cache?.clear() ?? Promise.resolve();
  }

  /** Inspect the response cache (entry count + keys). */
  cacheStats(): Promise<{ size: number; keys: string[] }> {
    return this.#cache?.stats() ?? Promise.resolve({ size: 0, keys: [] });
  }

  /**
   * How many calls each endpoint has had refused on budget, per region, since
   * the last reset.
   *
   * A quota refusal is not an error on every realm. On one reading through a
   * credential it is the ORDINARY answer to offering more than the key will
   * take: a full survey of China ran at a 39.8% refusal rate and the realm's
   * clan rotation held its cadence throughout. So the count is not an alarm,
   * it is the only thing that says WHICH endpoint is spending the key when a
   * rotation does start drifting. Nothing else can: the limiter paces a pool
   * and the refusal happens past it, one layer up, where only the caller's
   * path identifies the consumer.
   *
   * Counted here rather than at the call sites because this is the one place
   * the envelope's refusal is read, so no resource can be the one that forgets.
   */
  quotaRefusals(): QuotaRefusals {
    return Object.fromEntries(this.#quotaRefusals);
  }

  /** Read and clear, for a watcher reporting a rate over its own interval. */
  takeQuotaRefusals(): QuotaRefusals {
    const taken = this.quotaRefusals();
    this.#quotaRefusals.clear();
    return taken;
  }

  #countQuotaRefusal(region: Region, path: string): void {
    const key = `${region}|${path}`;
    this.#quotaRefusals.set(key, (this.#quotaRefusals.get(key) ?? 0) + 1);
  }

  applicationId(region: Region): string {
    return this.#appId(region);
  }

  /**
   * The default `language` applied to every call, if configured. Exposed for URL
   * builders (e.g. `auth.loginUrl`) that assemble a browser-facing request URL
   * without going through `wgFetch`, so they can match its param handling.
   */
  defaultLanguage(): WgLanguage | undefined {
    return this.#language;
  }

  #withHeaders(region: Region, extra?: Record<string, string>): Record<string, string> {
    return { ...(this.#headers?.(region) ?? {}), ...extra };
  }

  #trace_<T>(label: string, fn: () => Promise<T>): Promise<T> {
    return this.#trace ? this.#trace(label, fn) : fn();
  }

  /**
   * Next egress lane for a region (round-robin). Never empty: a region always
   * has at least the default lane. Callers acquire `lane.limiter` and pass
   * `lane.dispatcher` to fetch so the request goes out the chosen source IP on
   * its own rate budget.
   */
  /**
   * The lane a low-level GET/POST should use, or undefined for `RateLimit.None`
   * (and for a pooled limit with no region, which has no per-region bucket to
   * draw from). Shared by `get`/`getJson`/`getText`/`postJson` so a new pool is
   * wired in one place rather than in every primitive.
   */
  #laneFor(limit: RateLimit, region: Region | undefined): Lane | undefined {
    if (limit === RateLimit.None || !region) return undefined;
    return this.#pickLane(limit, region);
  }

  #pickLane(kind: RateLimiterKind, region: Region): Lane {
    const lanes = this.#lanes[kind][region];
    const cursor = this.#cursors[kind];
    const i = cursor[region] % lanes.length;
    cursor[region] = (i + 1) % lanes.length;
    const key = `${LANE_COUNTER_NAME[kind]}:${region}`;
    wgRequestCounts[key] = (wgRequestCounts[key] ?? 0) + 1;
    return lanes[i]!;
  }

  async #withRetries<T>(fn: () => Promise<T>): Promise<T> {
    let lastErr: unknown;
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      try {
        return await fn();
      } catch (err) {
        lastErr = err;
        if (attempt === RETRY_DELAYS_MS.length || !isRetriable(err)) throw err;
        await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt] ?? 1000));
      }
    }
    throw lastErr;
  }

  /**
   * Official WG API call: adds `application_id`, wg rate limit, WG envelope.
   * `opts.cache` overrides the default per-endpoint TTL: a number forces a TTL
   * (ms) for this call, `false` bypasses the cache entirely.
   */
  async wgFetch<T>(
    region: Region,
    path: string,
    params: Record<string, string>,
    opts?: {
      cache?: number | false;
      method?: "GET" | "POST";
      /**
       * Bypass the per-region rate limiter for this call. Reserved for rare,
       * user-blocking interactive calls (e.g. verifying a token during login)
       * that must not queue behind background traffic. Never use it for bulk or
       * background work, or the shared WG budget stops meaning anything.
       */
      skipRateLimit?: boolean;
    },
  ): Promise<T> {
    const method = opts?.method ?? "GET";
    const url = new URL(`https://${REGION_API_HOST[region]}${path}`);

    // WG's auth-mutating endpoints (`auth/prolongate`, `auth/logout`) require
    // POST and read their params, notably `access_token`, only from the form
    // body: a GET with the token in the query string returns
    // ACCESS_TOKEN_NOT_SPECIFIED, so tokens never leak into URLs or logs. Send
    // everything in the body and never cache these.
    let formBody: string | undefined;
    if (method === "POST") {
      const form = new URLSearchParams({
        application_id: this.#appId(region),
        ...params,
      });
      if (this.#language && !("language" in params)) {
        form.set("language", this.#language);
      }
      formBody = form.toString();
    } else {
      url.searchParams.set("application_id", this.#appId(region));
      if (this.#language && !("language" in params)) {
        url.searchParams.set("language", this.#language);
      }
      for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    }

    const ttl =
      method === "POST"
        ? 0
        : opts?.cache === false
          ? 0
          : (opts?.cache ?? defaultCacheTtl(path));
    const cacheKey = this.#cache && ttl > 0 ? `GET:${url.toString()}` : null;
    if (cacheKey) {
      const hit = await this.#cache!.get<T>(cacheKey);
      if (hit !== undefined) return hit;
    }

    const data = await this.#trace_(`wgFetch ${region} ${path}`, () =>
      this.#withRetries(async () => {
        const lane = this.#pickLane(RateLimit.Wg, region);
        if (!opts?.skipRateLimit) await lane.limiter.acquire();
        const t0 = Date.now();
        try {
          const res = await this.#fetch(url, {
            method,
            cache: "no-store",
            headers:
              method === "POST"
                ? this.#withHeaders(region, {
                    "content-type": "application/x-www-form-urlencoded",
                  })
                : this.#withHeaders(region),
            body: formBody,
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            dispatcher: lane.dispatcher,
          } as FetchInit);
          if (!res.ok) await throwHttp(res, url.pathname);
          const envelope = (await res.json()) as WgEnvelope<T>;
          if (envelope.status === "error") {
            if (envelope.error.message === QUOTA_REFUSAL_CODE) {
              this.#countQuotaRefusal(region, path);
            }
            throw new WargamingApiError(envelope.error.message, envelope.error.field);
          }
          return envelope.data;
        } catch (err) {
          if (isTimeoutError(err)) {
            console.warn(
              `[wgFetch ${region}] TIMEOUT after ${Date.now() - t0}ms on ${path} — G-Core block signal?`,
            );
          }
          throw err;
        }
      }),
    );

    if (cacheKey) await this.#cache!.set(cacheKey, data, ttl);
    return data;
  }

  /** Clan portal call (`<region>.wargaming.net`): portal rate limit + headers. */
  portalFetch<T>(region: Region, url: URL): Promise<T> {
    const headers = this.#withHeaders(region, {
      "x-requested-with": "XMLHttpRequest",
      accept: "application/json",
    });
    return this.#trace_(`portalFetch ${region} ${url.pathname}`, () =>
      this.#withRetries(async () => {
        const lane = this.#pickLane(RateLimit.Portal, region);
        await lane.limiter.acquire();
        const t0 = Date.now();
        try {
          const res = await this.#fetch(url, {
            headers,
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            dispatcher: lane.dispatcher,
          } as FetchInit);
          if (!res.ok) await throwHttp(res, url.pathname);
          return (await res.json()) as T;
        } catch (err) {
          if (isTimeoutError(err)) {
            console.warn(
              `[portal ${region}] TIMEOUT after ${Date.now() - t0}ms on ${url.pathname} — G-Core block signal?`,
            );
          }
          throw err;
        }
      }),
    );
  }

  /**
   * Low-level GET with retries + optional per-region rate limit, for WG
   * endpoints on non-standard hosts/shapes (stronghold game_api, globalmap,
   * wgn servers) and third-party sources. Returns the raw `Response`.
   */
  get(
    url: URL,
    opts?: { region?: Region; limit?: RateLimit; headers?: Record<string, string> },
  ): Promise<Response> {
    const region = opts?.region;
    const limit = opts?.limit ?? (region ? RateLimit.Wg : RateLimit.None);
    const headers = region
      ? this.#withHeaders(region, opts?.headers)
      : { ...(opts?.headers ?? {}) };
    return this.#trace_(`get ${url.host}${url.pathname}`, () =>
      this.#withRetries(async () => {
        const lane = this.#laneFor(limit, region);
        if (lane) await lane.limiter.acquire();
        const res = await this.#fetch(url, {
          headers,
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          dispatcher: lane?.dispatcher,
        } as FetchInit);
        if (!res.ok) await throwHttp(res, url.pathname);
        return res;
      }),
    );
  }

  async getJson<T>(
    url: URL,
    opts?: { region?: Region; limit?: RateLimit; headers?: Record<string, string> },
  ): Promise<T> {
    const res = await this.get(url, opts);
    return (await res.json()) as T;
  }

  /**
   * GET whose text body can be read through the response cache. For static
   * third-party files (the wot-src client XML/PO on GitHub raw) that change only
   * on a game patch: pass `cache` (a TTL in ms) so the body is stored under a
   * `TEXT:<url>` key in the pluggable store. Without a `cache` TTL (or without a
   * configured store) it behaves exactly like `get(...).text()`. Cached bodies
   * are shared across every tank that reads the same file (per-nation component
   * files, global crew/skill configs, localization), collapsing the per-tank
   * GitHub-raw fan-out to a single fetch per file per TTL window.
   */
  async getText(
    url: URL,
    opts?: {
      region?: Region;
      limit?: RateLimit;
      headers?: Record<string, string>;
      cache?: number;
    },
  ): Promise<string> {
    const ttl = opts?.cache ?? 0;
    const cacheKey = this.#cache && ttl > 0 ? `TEXT:${url.toString()}` : null;
    if (cacheKey) {
      const hit = await this.#cache!.get<string>(cacheKey);
      if (hit !== undefined) return hit;
    }
    const res = await this.get(url, opts);
    const text = await res.text();
    if (cacheKey) await this.#cache!.set(cacheKey, text, ttl);
    return text;
  }

  /**
   * Low-level JSON POST with the same retries + optional per-region rate limit
   * as `get`, for the handful of portal SPA endpoints that only accept POST
   * (e.g. the profile vehicles list).
   */
  async postJson<T>(
    url: URL,
    body: unknown,
    opts?: { region?: Region; limit?: RateLimit; headers?: Record<string, string> },
  ): Promise<T> {
    const region = opts?.region;
    const limit = opts?.limit ?? (region ? RateLimit.Wg : RateLimit.None);
    const headers = {
      "content-type": "application/json; charset=UTF-8",
      "x-requested-with": "XMLHttpRequest",
      ...(region ? this.#withHeaders(region, opts?.headers) : opts?.headers ?? {}),
    };
    return this.#trace_(`postJson ${url.host}${url.pathname}`, () =>
      this.#withRetries(async () => {
        const lane = this.#laneFor(limit, region);
        if (lane) await lane.limiter.acquire();
        const res = await this.#fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          dispatcher: lane?.dispatcher,
        } as FetchInit);
        if (!res.ok) await throwHttp(res, url.pathname);
        return (await res.json()) as T;
      }),
    );
  }
}
