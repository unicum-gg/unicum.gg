// What the ISR store KEEPS and what it drops, which is a policy rather than a
// cache: `cache-handler.js` owns reading and writing an entry, this owns which
// entries are allowed to survive each other.
//
// Its own file because the handler was already at the length this project keeps
// a file to before any of this existed, and because the two concerns genuinely
// part here: nothing below reads or writes a page, it only decides what leaves.

// The page addresses that are fixed once a region is chosen, generated from the
// route tree by `scripts/generate-page-routes.ts` so this file carries no list
// of its own. A pattern here is a whole path: `[language]` and `page/[n]`
// variants are deliberately absent, since six `lang` patterns across 36
// languages, 36 locales and 3 regions is 23,000 pages, which is larger than the
// store and would put this tier back in the position it exists to escape.
let SECTION_PATTERNS = new Set();
try {
  SECTION_PATTERNS = new Set(require("./isr-section-routes.generated.json"));
} catch {
  // Absent only if the generator has not run. Everything then lands in the long
  // tail, which is exactly how the store behaved before this split, so it
  // degrades rather than throwing at boot.
}

const REGIONS = new Set(["eu", "na", "asia"]);

/**
 * The page address a cache key names, or null when the key is not a page.
 *
 * The key is Next's own, `/route-cache/APP_PAGE/<hash>/$/<locale>/<path>`, so
 * the page's address is what follows `/$/` once the locale and an optional
 * region segment are removed. Both are stripped because a section is the same
 * section in every language and on every server: `/fr/eu/players/onslaught` and
 * `/de/players/onslaught` are two entries of one bounded page, and the tier is
 * about the SHAPE of an address rather than about how many copies of it exist.
 *
 * Anything with no `/$/` at all is not a page (Next caches fetches and route
 * handlers under the same prefix). Read once here so the two questions asked of
 * a key below cannot come to disagree about how one is parsed.
 */
function pagePath(key) {
  const at = key.lastIndexOf("/$/");
  if (at < 0) return null;
  const segments = key.slice(at + 3).split("/");
  // The locale, which every PAGE carries. A root-level file route carries none
  // (`/$/icon.svg`), and dropping its only segment would leave the empty path,
  // which is the home page: a locale has no dot in it, so that is what tells
  // the two apart.
  if (segments[0].includes(".")) return null;
  segments.shift();
  if (REGIONS.has(segments[0])) segments.shift();
  return segments.length ? `/${segments.join("/")}` : "/";
}

/** Whether a cache key is one of the pages a reader NAVIGATES BETWEEN. */
function isSectionKey(key) {
  const path = pagePath(key);
  return path !== null && SECTION_PATTERNS.has(path);
}

/**
 * Whether a cache key is a page of the unbounded population: a player, a clan,
 * a vehicle, a tournament team, in one of 36 languages.
 *
 * Narrower than "not a section" on purpose, because the long tail holds two
 * kinds of thing and only one of them is walked once. The other is Next's own
 * fetch and route-handler cache (a key with no `/$/`), which is written once
 * and read many times, the exact opposite profile, and `admitsTailWrite` must
 * never gate it.
 */
function isEntityPageKey(key) {
  const path = pagePath(key);
  return path !== null && !SECTION_PATTERNS.has(path);
}

/** Where a tier's running byte total lives, beside the index it describes. */
function tierBytesKey(index) {
  return `${index}:bytes`;
}

/**
 * Whether a tier is worth a full pass, in one small round trip.
 *
 * `trimTier` is the authority and it is expensive: it reads a tier's whole
 * index and weighs every member, 1,500 of each on this store, and it ran on
 * EVERY write (3.5% of a web worker's allocations, measured 2026-11-23).
 * What it answers is almost always "nothing to drop", because the two budgets
 * sum BELOW the Redis ceiling on purpose, so a tier with headroom was paying
 * the whole cost of the pass to learn that it has headroom.
 *
 * So the counter read here gates the pass and NEVER decides an eviction. A
 * write only ever adds to it and `trimTier` re-anchors it on the store's own
 * sizes at the end of every pass, so between two passes it can only OVERSTATE:
 * an overwritten entry is counted twice, and an entry that aged out is still
 * counted. Overstating opens the gate early, which costs a pass that finds
 * nothing to drop, which is what used to happen on every write anyway. That
 * asymmetry is the whole reason this is safe to put in front of the authority:
 * a drifting counter cannot hold an over-budget tier, it can only make us look
 * at one that is fine.
 *
 * **Which is a property of HOW the pass re-anchors, not a given**, and the
 * first version of it did not hold: the pass published its measured total with
 * a plain `SET`, which wipes the increments of every write that landed while
 * it was reading 1,500 members, so the counter came out BELOW the store by
 * about one entry per pass. Measured in production three minutes after the
 * deploy, 1.2 MiB under on a tier whose entries average 1.17 MB, and
 * reproduced by writing during a pass. `trimTier` now reads the counter in the
 * same transaction as the index and re-anchors with a relative `INCRBY` of the
 * difference, so a concurrent increment survives the pass and the result is
 * the measured total PLUS whatever arrived, which is the overstating side
 * again.
 *
 * The member cap is read with it rather than inferred, since a tier of small
 * entries can reach it while staying well under its bytes, and `zcard` is
 * O(1).
 *
 * **A counter that is absent while the index has members is not zero bytes.**
 * Its TTL is refreshed by every write, but the ISR instance runs `allkeys-lru`
 * at its ceiling, so Redis may evict it like any other key, and read as zero it
 * would close the gate on a full tier for good. Absent therefore means "ask
 * the store", and the pass is what rebuilds it.
 */
async function tierNeedsTrim(redis, { maxKeys }, index, budget) {
  const read = await redis
    .pipeline()
    .zcard(index)
    .get(tierBytesKey(index))
    .exec();
  // A pipeline that answered nothing says nothing about the tier, so let the
  // authority decide rather than skipping it on a failed read.
  if (!read) return true;
  const [[, members], [, counted]] = read;
  if (!Number(members)) return false;
  if (Number(members) > maxKeys) return true;
  if (counted === null || counted === undefined) return true;
  const bytes = Number(counted);
  return !Number.isFinite(bytes) || bytes > budget;
}

/**
 * Trim one tier to its byte budget, oldest access first.
 *
 * Summed from the size hash rather than from a running counter, because a
 * counter and the store drift apart the moment an entry leaves by TTL rather
 * than by eviction, and a drifting counter either trims a healthy cache or lets
 * Redis reach its ceiling, which is the failure this whole split exists to
 * prevent. One `hmget` over a tier's members is a single round trip, and this
 * runs on a write (a page regeneration), never on a read.
 *
 * It is no longer run on every write, though: `tierNeedsTrim` decides whether
 * it is worth one. What that changes here is the last write, which re-anchors
 * the tier's counter on the total this pass just measured, so the gate is
 * reading the store's own sizes again rather than its own history.
 *
 * A member whose size is missing has expired underneath the index, so it is
 * dropped from the index too: left there it would be weighed at zero forever
 * and slowly make the budget meaningless.
 */
async function trimTier(redis, { prefix, sizes, maxKeys, ttl }, index, budget) {
  // One transaction, so the counter read belongs to the same instant as the
  // member list: the re-anchor below is relative to THIS value, and a snapshot
  // taken a moment apart would hand back bytes that arrived in between.
  const [[, members], [, snapshot]] = await redis
    .multi()
    .zrange(index, 0, -1)
    .get(tierBytesKey(index))
    .exec();
  const held = Number(snapshot) || 0;
  if (!members.length) {
    await anchorTierBytes(redis, index, 0, held, ttl);
    return;
  }
  // Oldest first, so anything past the member cap goes before the pass below
  // even weighs what remains.
  const overflow = members.length - maxKeys;
  const capped = overflow > 0 ? members.slice(0, overflow) : [];
  const kept = overflow > 0 ? members.slice(overflow) : members;
  const measured = await redis.hmget(sizes, ...kept);
  let total = 0;
  const stale = [...capped];
  const weighed = [];
  for (const [i, member] of kept.entries()) {
    const bytes = Number(measured[i]);
    if (!Number.isFinite(bytes) || bytes <= 0) {
      stale.push(member);
      continue;
    }
    total += bytes;
    weighed.push([member, bytes]);
  }
  const drop = [...stale];
  // `weighed` is in the index's own order, which is oldest access first.
  for (const [member, bytes] of weighed) {
    if (total <= budget) break;
    drop.push(member);
    total -= bytes;
  }
  const pipe = redis.pipeline();
  for (const key of drop) pipe.del(prefix + key);
  if (drop.length) {
    pipe.zrem(index, ...drop);
    pipe.hdel(sizes, ...drop);
  }
  await pipe.exec();
  await anchorTierBytes(redis, index, total, held, ttl);
}

/**
 * Publish what a pass measured, without losing what arrived during it.
 *
 * `INCRBY` of the difference rather than `SET` of the total, because a write
 * that landed between the snapshot and here has already added its own bytes
 * and a `SET` would discard them (see `tierNeedsTrim`). Relative, the two
 * commute: the counter ends at the measured total plus whatever arrived, which
 * overstates by exactly those bytes until the next pass. Given the same TTL as
 * the index it describes, so neither outlives the other and a tier cannot come
 * back with a counter for entries it has lost.
 */
async function anchorTierBytes(redis, index, total, held, ttl) {
  const key = tierBytesKey(index);
  const pipe = redis.pipeline();
  pipe.incrby(key, total - held);
  pipe.expire(key, ttl);
  await pipe.exec();
}

/**
 * Whether an entity page's render may be WRITTEN to the store, or only served.
 *
 * **The long tail was a write-only store, and that is measured rather than
 * reasoned.** On 2026-12-08, with the fleet walking entity pages, its index
 * held 1,500 entries for 1.70 GB, taking 13.9 writes a second at 1.16 MB each,
 * so 16.1 MB/s. Read as last-access times, the WHOLE tier was 82 seconds old at
 * its oldest and 45 on average: an entry written there survives about a minute
 * and a half, against the 48 hours its own TTL gives it and the 24 hours the
 * page tells the edge it is good for. For one of those writes ever to be served
 * the same URL has to be asked twice inside that minute and a half, and the
 * population is millions of addresses walked once each, so nearly none of them
 * is. What the tier was buying was 16.1 MB/s of `v8.serialize` inside the render
 * process, the same bytes again into each worker's in-heap hot tier, and 21
 * deletions a second to make room, for pages nobody read.
 *
 * So a page earns its place on the SECOND ask rather than the first, which is
 * the one signal that separates the two populations without naming either: a
 * crawler's walk is distinct addresses, where a page somebody linked, or a
 * profile a clan is reading, comes back. The section tier is untouched, since
 * its whole point is that a reader clicking `/fr/clans` must not wait for a
 * render.
 *
 * One round trip, and it answers two things at once because both have to hold.
 * `SET NX` on a mark of its own is the doorkeeper: it reports whether this key
 * had been asked for inside the window, and sets the mark if it had not, so
 * nothing has to be released and a mark Redis evicts costs one more ask rather
 * than a wrong answer. `EXISTS` on the entry is the other half, and it is not an
 * optimisation: without it a key we ALREADY hold could have its background
 * revalidation refused once its mark expired, which would leave the stale entry
 * in the store to be served and re-rendered for the rest of its TTL. Holding a
 * page is itself proof that it earned the place.
 *
 * Fails OPEN, like every other Redis op in this handler: a store that cannot be
 * asked writes as it did before, so the gate can never cost a page.
 */
async function admitsTailWrite(redis, context, key) {
  const { prefix, doorkeeper, doorkeeperSeconds } = context;
  try {
    const read = await redis
      .pipeline()
      .set(doorkeeper + key, 1, "EX", doorkeeperSeconds, "NX")
      .exists(prefix + key)
      .exec();
    if (!read) return true;
    const [[markError, marked], [, held]] = read;
    // Refused on exactly ONE answer, the mark this call CREATED, which is the
    // only proof that nobody had asked for this address inside the window.
    // Everything else admits: a mark that was already there, a command that
    // errored, a shape this does not recognise. Written as the positive test
    // rather than as `marked === null` because that reads an unreachable store
    // as a first ask, which is backwards: ioredis answers a failed pipeline
    // command with `[error, undefined]`, so the narrow test refused every write
    // for as long as Redis was down. Caught by the gate's own test, and it is
    // the whole reason the branch is written this way round.
    if (markError || marked !== "OK") return true;
    return Number(held) === 1;
  } catch {
    return true;
  }
}

/**
 * Drop every namespace that is not this build's.
 *
 * A namespace is a build fingerprint, so each deploy starts an empty keyspace
 * beside the previous one and the old entries sit there until their 48h TTL
 * expires. That TTL cannot be shortened: it has to outlive the longest page
 * `revalidate`, which is 24h. So with the handful of deploys a busy day sees,
 * the store permanently carries several dead builds.
 *
 * Measured 2026-11-18 on the live store: SIX namespaces, 3,021 entries, of
 * which 1,501 belonged to the running build. Half of a 4 GiB instance was cache
 * for code that no longer exists, held under the same ceiling as the live
 * entries, so it was pushing them out.
 *
 * The cost is one brief cold window per deploy. A rolling update keeps the
 * previous containers serving for a few seconds, and this deletes entries they
 * are still reading, so they re-render until they are replaced. That is bounded
 * and happens once; losing half the cache is neither. The caller delays the
 * sweep past that drain for the same reason, and `unlink` frees the keys on
 * Redis's own thread so a large sweep never blocks a read.
 */
async function sweepStaleNamespaces(redis, deploy, batch = 500) {
  const mine = `isr:${deploy}:`;
  let cursor = "0";
  let dropped = 0;
  do {
    const [next, keys] = await redis.scan(
      cursor,
      "MATCH",
      "isr:*",
      "COUNT",
      batch,
    );
    cursor = next;
    const stale = keys.filter((key) => !key.startsWith(mine));
    if (stale.length) {
      await redis.unlink(...stale);
      dropped += stale.length;
    }
  } while (cursor !== "0");
  return dropped;
}

/**
 * Trim the tier a write landed in, if its gate says it is worth a pass.
 *
 * **The tier that was written is the only one that can need it.** A tier's
 * total grows when something is written to it and nothing else: an expiry and
 * a tag invalidation only ever remove entries, and no page's write lands in
 * two tiers. So trimming the other one here could only re-measure what its own
 * last write already settled, which is half of what this cost before the gate
 * is even consulted.
 */
async function trimWrittenTier(redis, context, index) {
  const budget = context.budgets.get(index);
  if (budget === undefined) return;
  if (!(await tierNeedsTrim(redis, context, index, budget))) return;
  await trimTier(redis, context, index, budget);
}

module.exports = {
  isSectionKey,
  isEntityPageKey,
  admitsTailWrite,
  tierBytesKey,
  tierNeedsTrim,
  trimTier,
  trimWrittenTier,
  sweepStaleNamespaces,
};
