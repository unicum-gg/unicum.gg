import { TankClient } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { getRedisClient } from "@unicum.gg/core/redis";

/**
 * Short-TTL Redis cache of the fully-serialized tank-detail JSON response.
 *
 * The tank-detail endpoint assembles ~16 sources per call (top players, specs,
 * MoE/MoM + history, research path, modules, the five wot-src fetchers, …) and
 * the page is `force-dynamic`, so every client navigation re-ran the whole
 * assembly — measured at 0.5–2.9s per nav in prod, versus ~50ms for the static
 * pages. Everything in the payload is static between game patches or refreshed
 * by daily crons (top players, MoE), so a plain TTL cache of the serialized
 * payload makes repeat navigations near-instant with no invalidation needed:
 * daily-granularity data is always fresh enough within 30 minutes.
 *
 * We cache the serialized string (not the object) so `Date`s stay ISO strings —
 * revived client-side by the shared response schema — exactly like the API's own
 * `Response.json`, and so a hit skips re-serialization too.
 *
 * The worker's `tank-warm` cron proactively refreshes every tank daily (bust +
 * re-fetch), so entries no longer rely on a visitor to (re)populate them. The
 * TTL is therefore set just above the daily warm interval: long enough that a
 * warmed entry never lapses back to cold between two runs (so navigation stays
 * instant across the whole catalogue), while the daily bust keeps the payload
 * within one day of the source's daily-granularity crons.
 */
export const TANK_DETAIL_TTL_SECONDS = 26 * 60 * 60;

/**
 * Generation of the payload shape, in the key.
 *
 * Entries outlive a deploy by up to 26 hours, so a field added to the payload
 * is a field absent from every warm entry until the TTL turns over: the code
 * expects it, the cache does not have it, and the page crashes on a hit and
 * works on a miss. Bumping this on any change to the assembled shape retires
 * the old generation instead of shipping that window.
 *
 * v2: the community rating headline joined the payload.
 * v3: the client the characteristics were read from, and the test build offered.
 * v4: `isHidden` on the vehicle meta. It also retires the entries written for
 *     vehicles that are hidden from now on: the cache answers before the slug is
 *     resolved, so without this they would keep serving a page that no longer
 *     has a catalogue entry behind it.
 * v5: `variant` on the vehicle meta.
 * v6: the top players carry their crests (see `top-player-badges`).
 * v7, v8, v9: taken twice, and so meaningless. The tank viewer was built on a
 *     branch that ran this counter up to nine on its own while these were being
 *     deployed from main, so each of those three numbers describes two
 *     different shapes depending on which side wrote the entry. The merge lands
 *     above the pair rather than continuing either.
 * v10: what a shell does against sloped armour and what it becomes once a
 *     calibrating gun deploys, which of the seven mechanics the vehicle's
 *     second state is, the vehicle this one was made from, and the gun's
 *     depression and elevation, which were each other's.
 * v11: the historical description in every language the WG encyclopedia answers
 *     in. Reading it is guarded (an entry without it falls back to the English
 *     already on the payload), so this bump is about the 26 hours a French
 *     reader would otherwise keep being served the English one, not a crash.
 * v20: why the game refuses to dress this vehicle, which the hero reads to stop
 *     offering a wardrobe on the hundred and eleven that cannot be painted.
 * v21: the addresses the hero's first picture is made of, so the page can name
 *     them in its markup instead of waiting for the viewer to work them out.
 * v22: the build those addresses are pinned to, beside them, so the viewer can
 *     read the same one. v21 shipped without it and was reverted, which is why
 *     this is a new number rather than a correction of that one: entries from
 *     it are still in Redis and carry only half the block.
 * v23: the same block, given to one vehicle while the way it was emitted was
 *     tried in the open. It failed, so v24 drops the file lists it carried and
 *     keeps only the build: an address in the payload is acted on the moment
 *     the payload arrives, and Next prefetches the payload of every link in
 *     view, so naming files there pulled a neighbour's whole vehicle.
 * v24: the build alone. Entries from v23 carry the lists and would be served
 *     under their own key, which is why this is a new number rather than a
 *     correction.
 * v25: the lists again, for a third way of emitting them: an inline script,
 *     which a prefetch fetches without running. A new number because v24
 *     entries carry only the build.
 * v26: `eventRole` on the vehicle meta, the day bots and bosses gained pages.
 * v27: `twins` and `withTwins`, the vehicles that are this one under another
 *   name and the Performances figures read across them.
 * v28: the timed abilities (the Victorious' Combat Throttle and the four tier
 *   XI ones) as a `mechanic` and an `ability` mode. A v27 entry says these
 *   vehicles have no mode, and would go on saying it for a day.
 * v29: `shopUrl`, the vehicle's page in the region's Premium Shop.
 * v30: `shopPrice`, the price that shop publishes for it, where it publishes
 *   one. v29 entries were written by a dev server before it existed.
 */
const SHAPE_VERSION = 30;

// The client is part of the key, not a second cache: the same tank on the test
// build is a different payload under the same slug, and the two must never
// answer for each other. Live keeps the bare key it has always had, so the
// entries the warm cron writes are the ones the common path reads.
function key(region: Region, slug: string, client: TankClient): string {
  const suffix = client === TankClient.CommonTest ? `:${TankClient.CommonTest}` : "";
  return `tankdetail:v${SHAPE_VERSION}:${region}:${slug.toLowerCase()}${suffix}`;
}

/** Cached JSON body for this (region, slug), or null on miss / no Redis. */
export async function getCachedTankDetailJson(
  region: Region,
  slug: string,
  client: TankClient = TankClient.Live,
): Promise<string | null> {
  // Dev-only escape hatch for the endpoint speed bench: force a miss so the
  // handler actually assembles the payload (with warm sub-caches), never a hit.
  if (process.env.PERF_BYPASS_PAYLOAD_CACHE === "1") return null;
  const redis = getRedisClient();
  if (!redis) return null;
  try {
    return await redis.get(key(region, slug, client));
  } catch {
    return null; // fail open: a Redis blip degrades to "no cache", never an error
  }
}

/** Store the serialized tank-detail JSON. Best-effort. */
export async function setCachedTankDetailJson(
  region: Region,
  slug: string,
  json: string,
  client: TankClient = TankClient.Live,
): Promise<void> {
  const redis = getRedisClient();
  if (!redis) return;
  try {
    await redis.set(key(region, slug, client), json, "EX", TANK_DETAIL_TTL_SECONDS);
  } catch {
    // ignore — caching is best-effort
  }
}
