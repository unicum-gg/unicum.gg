import { max, min } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { clanRefreshQueueByRegion, clansByRegion } from "@unicum.gg/shared";
import { wg } from "@unicum.gg/core/wargaming/client";
import type { Region } from "@unicum.gg/wargaming";
import { discoverClans } from "./clans";

/** WG's own ceiling on a `clans/info` request, so one batch is one request. */
const BATCH = 100;

/**
 * Consecutive empty batches that end the walk, and only past the highest id we
 * already know: below it the space demonstrably holds clans, so a run of dead
 * ids there is a gap to step over rather than the end of the realm.
 *
 * Five batches is 500 consecutive ids. Measured on China, 2026-12-02, in
 * contiguous centuries: 100 of 100 alive at 40,300, 40,500 and 40,700, then 0
 * of 100 at 40,900 and at every century probed above it, so the realm's top is
 * not ragged and the rule costs five requests. The gaps lower down are the
 * clans that have since disbanded, about 2% of a spread sample of the whole
 * space, which nothing near 500 in a row can come from.
 */
const EMPTY_BATCHES_TO_STOP = 5;

/**
 * `pending` is the clans found alive that we do not hold, so it is the work this
 * walk added rather than the rows it inserted. The two differ, and by most of a
 * walk: the queue bumps a row it already carries instead of inserting a second,
 * so a realm mid-drain reports thousands pending against a handful of new rows,
 * and the pending figure is the one that says how much is left to fetch.
 */
export type ClanIdSpaceProgress = {
  cursor: number;
  scanned: number;
  live: number;
  absent: number;
  pending: number;
  failed: number;
};

export type ClanIdSpaceResult = Omit<ClanIdSpaceProgress, "cursor"> & {
  from: number;
  through: number;
};

/**
 * The lowest and highest clan id we hold or have queued on this realm.
 *
 * Both tables, because they answer different halves of the same question: a
 * clan we have written is one we resolved, and a clan still queued is one the
 * seed found and the drain has not reached. Either proves the id exists.
 */
async function knownIdBounds(
  region: Region,
): Promise<{ min: number; max: number } | null> {
  const clans = clansByRegion[region];
  const queue = clanRefreshQueueByRegion[region];
  const [held] = await db
    .select({ lo: min(clans.id), hi: max(clans.id) })
    .from(clans);
  const [queued] = await db
    .select({ lo: min(queue.clanId), hi: max(queue.clanId) })
    .from(queue);
  const los = [held?.lo, queued?.lo].filter((v): v is number => v != null);
  const his = [held?.hi, queued?.hi].filter((v): v is number => v != null);
  if (los.length === 0 || his.length === 0) return null;
  return { min: Math.min(...los), max: Math.max(...his) };
}

/**
 * Walk a realm's clan id space and queue every clan we do not already hold.
 *
 * The companion of `seed-clans` and the same relation `enumerate-tournaments`
 * has to `seed-tournaments`: the seed mirrors what the listing publishes, and
 * this one asks the realm directly, because the listing publishes less than
 * exists. `clans/list` is paginated by offset over an ordering that moves while
 * it is read (`-members_count`, since a clan gains and loses members between
 * two pages), so a 324-page walk skips rows by construction, and on a realm
 * where the drain takes days the skipped rows are not caught up by anything.
 *
 * Measured on China, 2026-12-02: the seed had found 31,041 ids of a space that
 * is 100% alive in contiguous centuries up to 40,799 and empty from 40,900, so
 * roughly 9,760 live clans were missing. All 100 of 100 sampled from the ids the
 * clan-history spider had turned up that day answered, which is what settled
 * that these are real clans the listing dropped rather than disbanded ones from
 * a player's past. The spider was finding them at about 90 an hour, four months
 * for the rest, and it cost 47% of the realm's request budget to do it.
 *
 * Clan ids are sequential per realm, which is what makes this possible at all,
 * and the whole id space is one request per hundred: 409 requests covers China
 * end to end, and 3,616 covers Europe's 361,572 ids.
 *
 * It asks before it queues rather than queueing the whole range blind. Queueing
 * blind needs no request at all, since the drain already reads an id that is not
 * a clan as a ghost and drops it, but it would put every dead id in the space
 * through the drain one tick at a time, which on Europe is around a hundred
 * thousand of them. One request per hundred ids is cheaper than that everywhere.
 *
 * `strict` is what makes the answer trustworthy: without it a refused request
 * comes back as an empty Map, indistinguishable from a hundred ids that are not
 * clans, and the run would skip them for good while reporting success. A failed
 * batch is counted and left alone instead, so re-running asks for it again.
 *
 * Queuing IS the progress, in batch order, so the run is interruptible and
 * resumable: a clan already held is skipped, and the cursor it prints is where
 * to resume with `--from`.
 */
export async function enumerateClanIdSpace(
  region: Region,
  options: {
    from?: number;
    to?: number;
    limit?: number;
    onProgress?: (progress: ClanIdSpaceProgress) => void;
  } = {},
): Promise<ClanIdSpaceResult> {
  const bounds = await knownIdBounds(region);
  // With no clan known at all there is no realm-shaped place to start, and
  // guessing one would walk an empty space until the stop rule fired. Seed
  // first: one page of `clans/list` is enough to anchor this.
  const from = options.from ?? bounds?.min;
  if (from === undefined) {
    throw new Error(
      `[clan-id-space-${region}] no clan known on this realm, so the id space ` +
        `has no anchor: run \`seed-clans ${region}\` first, or pass --from.`,
    );
  }
  // Below the highest id we know, an empty batch is a gap rather than the end.
  // Read off what we hold and never off `--to`, which bounds the range asked
  // for and says nothing about where the realm stops: conflating the two made
  // an explicit `--to` disable the stop rule, so a generous one walked hundreds
  // of batches through an empty tail instead of ending five past the top.
  const dense = bounds?.max ?? from;

  let cursor = from;
  let scanned = 0;
  let live = 0;
  let absent = 0;
  let pending = 0;
  let failed = 0;
  let emptyRun = 0;

  for (;;) {
    if (options.to !== undefined && cursor > options.to) break;
    if (options.limit !== undefined && scanned >= options.limit) break;

    const ids = Array.from({ length: BATCH }, (_, i) => cursor + i);
    let found: number[] | null = null;
    try {
      const infos = await wg.region(region).api.wot.clans.infoBatch({
        clanIds: ids,
        fields: ["tag"],
        strict: true,
      });
      found = Array.from(infos.keys());
    } catch (err) {
      failed += ids.length;
      console.error(
        `[clan-id-space-${region}] batch at ${cursor} failed, leaving its ${ids.length} ids unread:`,
        err instanceof Error ? err.message : err,
      );
    }

    if (found !== null) {
      scanned += ids.length;
      live += found.length;
      absent += ids.length - found.length;
      if (found.length > 0) {
        pending += await discoverClans(region, found);
        emptyRun = 0;
      } else if (cursor > dense) {
        emptyRun += 1;
      }
    }

    options.onProgress?.({ cursor, scanned, live, absent, pending, failed });
    if (emptyRun >= EMPTY_BATCHES_TO_STOP) break;
    cursor += BATCH;
  }

  return { from, through: cursor - 1, scanned, live, absent, pending, failed };
}
