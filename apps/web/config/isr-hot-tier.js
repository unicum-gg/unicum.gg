// The per-worker, in-heap tier of the ISR cache, and the only one that lives
// inside the render process.
//
// Its own file for the reason `isr-tiers.js` is: `cache-handler.js` owns the
// store, which is shared, durable and bounded in Redis, and this owns the copy
// each worker keeps in its own V8 heap. They answer different questions and
// fail in different ways, a full heap killing the worker where a full Redis
// only costs a render, and the handler was already past the length this project
// keeps a file to with both of them in it.
//
// Plain CommonJS and no workspace imports, like the two modules beside it: this
// is loaded by `next start` from disk, outside the transpiled bundle.

const v8 = require("node:v8");

// The tier itself. Also the sole store in dev / when Redis is
// down. Per-instance; holds the parsed entry objects directly.
//
// BOUNDED IN BYTES, not in entries, and that is the whole reason this block
// looks the way it does. A count cap is what the header above rightly refuses
// for the disk cache, and it had been reintroduced here: 256 entries sounds
// small until the entries are measured. Measured 2026-10-21: the 601 entries in
// the ISR Redis averaged 1870 kB with the heaviest at 8.6 MB, so 256 of them is
// 479 MB of V8 heap per worker at that average and 2.2 GB at the top, times
// three workers. The cluster is sized by memory rather than by cores
// (`ecosystem.config.cjs` divides a budget across the workers and PM2 kills one
// that passes its share), so that is not a cache growing too large, it is the
// cluster dying on a schedule: each of the three workers was killed 82 times in
// 36 hours, two of them within the same minute, which leaves one process
// serving the whole site.
//
// The budget is read from the heap ceiling this worker is actually running
// under rather than written down here, so it follows `WEB_CLUSTER_INSTANCES`
// and `WEB_MEMORY_BUDGET_MB` on its own. A second copy of that arithmetic is
// exactly how `NON_HEAP_MB` came to describe something 500 MB away from what it
// measures.
const LRU_MAX_SIZE = 256;
const HOT_TIER_HEAP_SHARE = 0.1;
const LRU_MAX_BYTES =
  Number(process.env.NEXT_ISR_HOT_TIER_BYTES) ||
  Math.floor(v8.getHeapStatistics().heap_size_limit * HOT_TIER_HEAP_SHARE);
// A page past this is served from Redis and never held in the heap. It bounds
// what ONE entry may take of the budget above, so a single 8.6 MB page cannot
// evict every other page in order to hold itself. What refusing it costs is a
// `v8.deserialize` on each hit instead of a map lookup, which is why it is not
// set lower: the pages that exceed it are the ones whose deserialisation is
// expensive, so excluding more of them spends CPU to save heap.
const MAX_ENTRY_BYTES =
  Number(process.env.NEXT_ISR_MAX_ENTRY_BYTES) || 2_097_152;
// What an entry is charged when its size is not known, which happens only when
// Redis is down or refused it: the exact size is the serialised buffer's length,
// and that buffer exists only because Redis needs it. Charging the measured
// average keeps the bound honest without serialising a second time to weigh it.
const ASSUMED_ENTRY_BYTES = 1_914_880;

// Entries are held as `{ entry, bytes }` so the running total can never drift
// from what the map contains, which a parallel size map would allow.
const lru = (globalThis.__isrLru ||= new Map());
let lruBytes = 0;
for (const held of lru.values()) lruBytes += (held && held.bytes) || 0;

/** Insert into the hot tier, evicting oldest-first until both bounds hold. */
function lruSet(key, entry, bytes) {
  const held = lru.get(key);
  if (held) {
    lru.delete(key);
    lruBytes -= held.bytes;
  }
  // Too big to hold. It stays in Redis, and the copy deleted just above must
  // not come back, so this returns rather than keeping a now-stale entry.
  if (bytes > MAX_ENTRY_BYTES) return;
  lru.set(key, { entry, bytes });
  lruBytes += bytes;
  for (const [k, v] of lru) {
    if (lruBytes <= LRU_MAX_BYTES && lru.size <= LRU_MAX_SIZE) break;
    // Never the entry just written: it is the newest, so evicting it would pay
    // for an eviction and keep nothing.
    if (k === key) continue;
    lru.delete(k);
    lruBytes -= v.bytes;
  }
}

/**
 * Replace a held entry in place, and only if it is already held.
 *
 * What the admission gate needs so refusing a write cannot leave a stale page
 * being served: a key the store declined may still be in THIS worker's heap
 * from when it was admitted, and leaving the old copy there would have Next
 * serve it and re-render behind it for the rest of the process's life. It
 * never INSERTS, which is the other half of what the gate buys: an address
 * walked once stops taking a share of a hot tier bounded at a tenth of the
 * heap, where its hit rate is the tail's own.
 *
 * The held size is kept rather than re-measured: two renders of one page differ
 * by bytes, and knowing the new size exactly would mean serialising the entry,
 * which is what was just declined.
 */
function lruRefresh(key, entry) {
  const held = lru.get(key);
  if (held) held.entry = entry;
}

/** The hot-tier entry for a key, or null. */
function lruGet(key) {
  const held = lru.get(key);
  return held ? held.entry : null;
}

/**
 * Drop every held entry carrying one of these tags.
 *
 * The handler's own invalidation, which has to reach this tier as well as the
 * store: a tag is revalidated because the data behind it moved, and a copy in
 * one worker's heap would go on serving the old page until it was evicted on
 * size alone.
 */
function lruDropTagged(tags) {
  for (const [key, held] of lru) {
    const { entry, bytes } = held;
    if (entry.tags && entry.tags.some((tag) => tags.includes(tag))) {
      lru.delete(key);
      lruBytes -= bytes;
    }
  }
}

module.exports = {
  ASSUMED_ENTRY_BYTES,
  lruSet,
  lruGet,
  lruRefresh,
  lruDropTagged,
};
