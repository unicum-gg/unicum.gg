// Custom Next.js ISR cache handler — wired in via `next.config.ts` (`cacheHandler`).
//
// WHY THIS EXISTS
// The player and clan pages are `force-static` + `revalidate` with on-demand
// generation over ~2M+ entities. Next's DEFAULT server cache writes every
// generated page to the container's local disk (`.next/server/app/...`) with
// **no eviction**, so it grows without bound and eventually fills the disk —
// which once took the production DB down (postgres could no longer write) and
// even truncated root's authorized_keys. Per the Next.js self-hosting guide
// ("Caching and ISR"), the fix is a custom cacheHandler backed by durable
// storage with an eviction policy. We back it with the Redis we already run.
//
// EVICTION (two bounds, belt-and-suspenders)
//  - A per-entry TTL (`TTL_SECONDS`) ages out the long tail. It is kept well
//    above the pages' `revalidate` (1800s) on purpose, so stale-while-revalidate
//    still has an entry to serve while a fresh one regenerates.
//  - A hard key-count cap (`MAX_REDIS_KEYS`) with an LRU index (a sorted set
//    scored by access time) evicts the oldest keys, so the handler bounds Redis
//    itself instead of relying solely on a `maxmemory` policy. A Redis
//    `maxmemory` + `allkeys-lru` is still worth setting as an ultimate backstop.
//
// RUNTIME NOTE
// This runs in the raw Node runtime of `next start`, OUTSIDE the transpiled app
// bundle, so it is plain CommonJS and imports nothing from the TS workspace
// packages. Entries are stored with `v8.serialize` so cache payloads (which
// contain Buffers, e.g. the RSC stream) round-trip losslessly — plain JSON
// would turn a Buffer into `{type:"Buffer",...}` and corrupt the page.

const crypto = require("node:crypto");
const fs = require("node:fs");
// Pure, and its own module so a unit test can reach it without opening the
// Redis connection this file makes on import.
const { deflateEntry, inflateEntry } = require("./cache-entry-codec.js");
const path = require("node:path");
const v8 = require("node:v8");
const Redis = require("ioredis");
const { PHASE_PRODUCTION_BUILD } = require("next/constants");

// Namespace by the assets this build actually produced.
//
// This used to key off `DEPLOYMENT_ID`, which nothing sets in the deployment, so
// every build collapsed into a single `nover` namespace and the isolation the
// scheme promised never existed. Two ways that bites, both observed:
//   - a fresh deploy serves the previous build's HTML, whose chunk filenames
//     404 against the new assets (dead page, no hydration);
//   - a local `next start` shares the namespace outright. It runs with
//     NODE_ENV=production, and dev's REDIS_URL points at the SHARED prod Redis,
//     so a developer rendering a page on their machine overwrites the
//     production entry with HTML referencing chunks that exist only locally.
// Hashing the build manifest ties the keyspace to the emitted assets instead of
// to a commit (identical sources with uncommitted edits still differ), so
// neither case can reach the other's entries. Stale namespaces age out via TTL.
//
// The fingerprint is the sorted list of emitted chunk filenames, which are
// content-hashed: change a component and the names change with it. It is
// deliberately not `build-manifest.json`, which only lists the framework
// entries and stayed identical across two builds that differed in app code.
//
// No chunk directory means no way to prove which build we are, so Redis stays
// off rather than risk writing into someone else's keyspace: the in-memory tier
// below still serves the instance, bounded.
// `turbopackIgnore` on both filesystem calls: they are resolved at RUNTIME
// against the running container's own output directory, but Turbopack reads
// them statically while tracing, cannot narrow `process.cwd()` or the env var,
// and so pulls the entire project (11k files) into the middleware's file trace.
// Nothing here needs bundling — this module is loaded by `next start` from disk,
// outside the bundle — so telling the tracer to skip it is exactly right.
function buildFingerprint() {
  const dist = path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    process.env.NEXT_DIST_DIR || ".next",
  );
  try {
    const names = fs
      .readdirSync(/*turbopackIgnore: true*/ path.join(dist, "static", "chunks"))
      .sort();
    if (!names.length) return null;
    return crypto
      .createHash("sha1")
      .update(names.join("\n"))
      .digest("hex")
      .slice(0, 12);
  } catch {
    return null;
  }
}

const DEPLOY = buildFingerprint();
const CACHE_PREFIX = `isr:${DEPLOY}:v:`;
const TAGS_PREFIX = `isr:${DEPLOY}:tag:`;
// One index per POPULATION, not one for the whole store, and that split is the
// whole point of this file's eviction policy.
//
// Measured 2026-11-18 on the live store: of its 2,761 page entries, 2,650 were
// a single player, clan, tank or tournament team, in 36 languages. `/clans`,
// `/maps`, `/players/onslaught`, `/players/marks` and `/coverage` held ZERO
// entries between them and `/players` held one. The pages a reader actually
// clicks between were not merely evicted sometimes, they were absent, so every
// such click was a full re-render at the origin: 532 ms for `/fr/clans` and
// 3,572 ms for `/fr/players/onslaught`, measured in the browser against
// production.
//
// The cause is that one LRU cannot serve two populations of wildly different
// size. The sections are a few dozen patterns; the rest is millions of pages a
// crawler walks once and nobody asks for again. Under a single LRU whatever is
// being walked is always the more recently used, so the bounded population is
// always what loses, which is exactly backwards.
const SECTION_INDEX = `isr:${DEPLOY}:lru:section`;
const TAIL_INDEX = `isr:${DEPLOY}:lru:tail`;
// What each entry costs, so a tier can be bounded in bytes rather than in keys.
// A count cap is what let the store fill to its Redis ceiling in the first
// place: `MAX_REDIS_KEYS` is 10,000 and the entries average 1.17 MB, so the cap
// stood at 11.7 GB against a 4 GB ceiling and never once applied. Redis's own
// `allkeys-lru` was doing all the evicting, and it cannot tell a leaderboard
// from a crawled profile.
const SIZES = `isr:${DEPLOY}:size`;

// Must stay ABOVE the longest page `revalidate` (currently 24h on the entity
// pages) so the entry survives in Redis for the whole cache window: if it aged
// out first, the next hit would be a full cold regen at the origin even though
// the edge still wants the page. 2 days gives the 24h pages headroom for their
// background revalidation.
const TTL_SECONDS = Number(process.env.NEXT_ISR_CACHE_TTL_SECONDS) || 172_800;
// A per-tier member cap, kept alongside the byte budgets because it bounds what
// a trim itself costs: the pass reads a tier's whole index and weighs it in one
// `hmget`, so an index nobody capped would make its own eviction the expensive
// part. The bytes are what decide which entries go; this only decides how many
// an index may hold before the oldest are dropped regardless of their size.
const MAX_REDIS_KEYS = Number(process.env.NEXT_ISR_CACHE_MAX_KEYS) || 10_000;
// The two tiers' budgets. They must SUM BELOW the Redis `maxmemory` ceiling
// (4 GiB on the dedicated instance), because the whole point is that this
// handler decides what goes rather than leaving it to `allkeys-lru`: once the
// instance reaches its ceiling, Redis evicts blind and no policy here can hold
// a page it has decided to drop. The remainder is headroom for the tag sets,
// the two indexes and the size hash.
const SECTION_BYTES =
  Number(process.env.NEXT_ISR_SECTION_BYTES) || 1_610_612_736; // 1.5 GiB
const TAIL_BYTES = Number(process.env.NEXT_ISR_TAIL_BYTES) || 2_147_483_648; // 2 GiB
const TIMEOUT_MS = 1_000;
// How recently an entity page must have been asked for before its render is
// written to the store, rather than only served (see `admitsTailWrite`). The
// mark is one small key per candidate address with this as its TTL, so the
// window sets both how generous the gate is and what the marks cost: fifteen
// minutes is about 12,000 of them on the measured write rate, a few megabytes
// against the 2 GiB the pages themselves were taking.
const DOORKEEPER_PREFIX = `isr:${DEPLOY}:seen:`;
const DOORKEEPER_SECONDS =
  Number(process.env.NEXT_ISR_DOORKEEPER_SECONDS) || 900;

// Prefer a DEDICATED Redis for the ISR cache, falling back to the shared one.
//
// The shared instance runs `allkeys-lru` at its memory ceiling, mixing this
// cache with the WG response cache, the live pub/sub and sessions. A leaderboard
// page is read from the ORIGIN only when its edge (CF) copy expires — every
// ~30-60 min — while the WG cache is touched every second, so under LRU the
// leaderboard HTML is always the "least recently used" and gets evicted first.
// The next visitor then eats a full synchronous regeneration (2-7s), and with no
// `loading.tsx` the App Router freezes on the previous page until the RSC lands.
//
// On an instance holding ONLY ISR entries, the same leaderboards are among the
// MOST recently accessed (the one-shot entity long tail is older), so they
// survive and the origin serves stale instantly. Point `NEXT_ISR_REDIS_URL` at
// that instance; unset, it degrades to the shared Redis exactly as before.
const ISR_REDIS_URL = process.env.NEXT_ISR_REDIS_URL || process.env.REDIS_URL;

const {
  ASSUMED_ENTRY_BYTES,
  lruSet,
  lruGet,
  lruRefresh,
  lruDropTagged,
} = require("./isr-hot-tier");

// Redis only at runtime in production: never during `next build`
// (PHASE_PRODUCTION_BUILD), and never in dev — dev's Redis URL points at the
// SHARED prod Redis, which a dev run must not write ISR entries into. The
// build fingerprint is the third condition: see `buildFingerprint` above.
let redis = null;
let ready = false;
if (
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD &&
  ISR_REDIS_URL &&
  DEPLOY
) {
  try {
    redis = new Redis(ISR_REDIS_URL, {
      family: 0, // dual-stack DNS (some managed Redis hosts resolve via IPv6)
      lazyConnect: true,
      maxRetriesPerRequest: 2,
      // Reconnect FOREVER (capped backoff), never `null`: returning null makes
      // ioredis give up permanently, so a Redis blip longer than the old ~7.5s
      // window (e.g. the dedicated cache Redis restarting) severed the ISR cache
      // until the next web deploy, silently dropping every page to the in-memory
      // tier. Individual commands still fail-open fast (maxRetriesPerRequest +
      // withTimeout, and every op is gated on `ready`), so retrying the socket
      // forever never blocks a request; it just lets the cache heal on its own.
      retryStrategy: (times) => Math.min(times * 200, 2_000),
    });
    redis.on("ready", () => {
      ready = true;
    });
    for (const ev of ["error", "close", "reconnecting", "end"]) {
      redis.on(ev, () => {
        ready = false;
      });
    }
    redis.connect().catch((err) =>
      console.warn("[isr-cache] redis connect failed:", err && err.message),
    );
  } catch (err) {
    console.warn("[isr-cache] redis init failed:", err && err.message);
    redis = null;
  }
}

// Bound every Redis op so a slow-but-connected server can never stall a request.
function withTimeout(promise) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("redis timeout")), TIMEOUT_MS),
    ),
  ]);
}

const {
  isSectionKey,
  isEntityPageKey,
  admitsTailWrite,
  tierBytesKey,
  trimWrittenTier,
  sweepStaleNamespaces,
} = require("./isr-tiers");

// Which tier a key belongs to, read once per op.
const indexFor = (key) => (isSectionKey(key) ? SECTION_INDEX : TAIL_INDEX);

const TIER_CONTEXT = {
  prefix: CACHE_PREFIX,
  sizes: SIZES,
  maxKeys: MAX_REDIS_KEYS,
  ttl: TTL_SECONDS,
  doorkeeper: DOORKEEPER_PREFIX,
  doorkeeperSeconds: DOORKEEPER_SECONDS,
  budgets: new Map([
    [SECTION_INDEX, SECTION_BYTES],
    [TAIL_INDEX, TAIL_BYTES],
  ]),
};

// Trim the written tier if it needs it. Best-effort and never awaited by a
// request, so a store that cannot be read costs the page nothing.
async function evictIfNeeded(index) {
  if (!redis || !ready) return;
  try {
    await trimWrittenTier(redis, TIER_CONTEXT, index);
  } catch {
    // eviction is best-effort
  }
}

// Past the rolling update's drain, so the containers being replaced keep their
// cache for the seconds they are still serving (see `sweepStaleNamespaces`).
const SWEEP_DELAY_MS = Number(process.env.NEXT_ISR_SWEEP_DELAY_MS) || 60_000;
if (redis && DEPLOY) {
  const timer = setTimeout(() => {
    if (!ready) return;
    sweepStaleNamespaces(redis, DEPLOY)
      .then((dropped) => {
        if (dropped) {
          console.log(`[isr-cache] dropped ${dropped} key(s) from older builds`);
        }
      })
      .catch(() => {
        // A sweep that fails costs the store nothing it did not already have:
        // those entries still age out on their own TTL.
      });
  }, SWEEP_DELAY_MS);
  // Never hold the process open for a cache sweep.
  if (typeof timer.unref === "function") timer.unref();
}

// Nothing is cached in development, in either tier.
//
// A dev server has to render every request against the code as it stands,
// and a page held here outlives the compile it was rendered by: its HTML names
// the entry chunk list of that compile, so once Turbopack rebuilds the entry
// (which a fresh server does on the first HMR connect), every held page
// answers with a chunk list the server no longer has. The HMR client reads
// that as "HMR hash mismatch" and reloads, the reload is served the same held
// page, and the open tab reloads forever: every ISR page, every second or two,
// with no source file changing and nothing in the server log but
// `Compiled in` (2026-12-20). Next's own dev server never serves ISR; this
// handler did, through its in-heap tier.
const DEV = process.env.NODE_ENV === "development";

module.exports = class CacheHandler {
  constructor(options) {
    this.options = options;
  }

  async get(key) {
    if (DEV) return null;
    if (redis && ready) {
      try {
        const raw = await withTimeout(redis.getBuffer(CACHE_PREFIX + key));
        if (raw) {
          const buf = await inflateEntry(raw);
          const entry = v8.deserialize(buf);
          // bump access time in this key's OWN tier, populate the hot tier
          redis
            .zadd(indexFor(key), Date.now(), key)
            .catch(() => {});
          // The DECOMPRESSED length, which is what the hot tier costs: that tier
          // holds the entry in this process's memory, where it is not gzipped.
          // Redis's own occupancy is the compressed length, which `set` records.
          lruSet(key, entry, buf.length);
          return entry;
        }
      } catch {
        // fall through to the in-memory tier
      }
    }
    return lruGet(key);
  }

  async set(key, data, ctx) {
    if (DEV) return;
    const tags = (ctx && ctx.tags) || [];
    const entry = { value: data, lastModified: Date.now(), tags };
    const index = indexFor(key);

    // Asked BEFORE the serialisation, which is the cost the gate exists to
    // avoid: 1.16 MB of `v8.serialize` inside the render process, measured
    // 13.9 times a second. A refused page is still SERVED, from the render that
    // just produced it, and still refreshes the hot tier where that tier
    // already holds it: what is declined is only the place in the store.
    if (
      redis &&
      ready &&
      index === TAIL_INDEX &&
      isEntityPageKey(key) &&
      !(await admitsTailWrite(redis, TIER_CONTEXT, key))
    ) {
      lruRefresh(key, entry);
      return;
    }

    // Serialised BEFORE the hot tier sees it, because the buffer Redis needs is
    // also the only exact measure of what the entry costs, and the hot tier is
    // bounded in bytes. Weighing it any other way would mean serialising twice
    // or reading Next's internal payload shape, which moves between versions.
    let buf = null;
    if (redis && ready) {
      try {
        buf = v8.serialize(entry);
      } catch {
        // Unserialisable: it cannot go to Redis. It is still held in the hot
        // tier, charged at the assumed size, as it was before this bound.
      }
    }
    lruSet(key, entry, buf ? buf.length : ASSUMED_ENTRY_BYTES);
    if (!buf) return; // no Redis, or unserialisable: the hot tier has it
    // What Redis holds, and therefore what the tier is charged: every byte
    // counted from here on is the compressed one, or the budgets would be spent
    // on a size the store does not actually carry.
    const stored = await deflateEntry(buf);
    try {
      const pipe = redis.pipeline();
      pipe.set(CACHE_PREFIX + key, stored, "EX", TTL_SECONDS);
      pipe.zadd(index, Date.now(), key);
      pipe.hset(SIZES, key, stored.length);
      // What the tier's gate reads. Folded into this pipeline so a write pays
      // no extra round trip for it, and deliberately blind to whether this key
      // is new or an overwrite: reading the old size first would be a
      // read-modify-write across five workers, and the one error that costs is
      // an overstatement, which `tierNeedsTrim` is built to absorb.
      pipe.incrby(tierBytesKey(index), stored.length);
      pipe.expire(index, TTL_SECONDS); // don't let the index outlive its entries
      pipe.expire(SIZES, TTL_SECONDS);
      pipe.expire(tierBytesKey(index), TTL_SECONDS);
      for (const tag of tags) {
        pipe.sadd(TAGS_PREFIX + tag, key);
        pipe.expire(TAGS_PREFIX + tag, TTL_SECONDS);
      }
      await withTimeout(pipe.exec());
      evictIfNeeded(index); // async, non-blocking
    } catch {
      // best-effort write; the in-memory tier still holds the entry
    }
  }

  async revalidateTag(tags) {
    const list = Array.isArray(tags) ? tags : [tags];
    lruDropTagged(list);
    if (!redis || !ready) return;
    try {
      for (const tag of list) {
        const keys = await withTimeout(redis.smembers(TAGS_PREFIX + tag));
        if (!keys.length) continue;
        const pipe = redis.pipeline();
        for (const k of keys) {
          pipe.del(CACHE_PREFIX + k);
          pipe.zrem(SECTION_INDEX, k);
          pipe.zrem(TAIL_INDEX, k);
          pipe.hdel(SIZES, k);
        }
        pipe.del(TAGS_PREFIX + tag);
        await withTimeout(pipe.exec());
      }
    } catch {
      // best-effort invalidation
    }
  }

  resetRequestCache() {}
};
