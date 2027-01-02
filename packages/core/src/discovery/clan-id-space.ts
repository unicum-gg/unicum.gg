import { db } from "@unicum.gg/core/db";
import { clanRefreshQueueByRegion, clansByRegion } from "@unicum.gg/shared";
import { wg } from "@unicum.gg/core/wargaming/client";
import type { Region } from "@unicum.gg/wargaming";
import { refreshClansByIdsBatch } from "@unicum.gg/core/clans/repository";
import { idSpaceAnchors } from "./id-space-anchors";

/** WG's own ceiling on a `clans/info` request, so one batch is one request. */
const BATCH = 100;

/**
 * Consecutive empty batches that end the walk upward past the top we know.
 *
 * Five batches is 500 consecutive ids. Measured on China, 2026-12-02, in
 * contiguous centuries: 100 of 100 alive at 40,300, 40,500 and 40,700, then 0
 * of 100 at 40,900 and at every century probed above it, so a realm's top is
 * not ragged and the rule costs five requests.
 */
const EMPTY_BATCHES_TO_STOP = 5;

/**
 * Waits before asking a refused batch again.
 *
 * The transport deliberately does not retry a quota refusal, because its
 * `acquire` sits inside the retry closure so each attempt takes another
 * reservation from the bucket that just refused. A walk run by hand is the one
 * place where waiting IS the cure: nothing else is queued behind it, the
 * refusal is a window closing rather than a failure, and asking again a minute
 * later costs one request. Without this the first full run on China read 9,500
 * of 43,600 ids and left 34,200 unread.
 */
const REFUSAL_WAITS_MS = [5_000, 15_000, 30_000, 60_000];

/**
 * Consecutive batches that may fail outright before the run gives up.
 *
 * A credential that has stopped answering must not make this walk the rest of
 * the id space one refusal at a time, and the cursor it reports is where to
 * resume.
 */
const MAX_CONSECUTIVE_FAILURES = 10;

/**
 * Pause between batches, so the walk leaves the realm's drain something.
 *
 * It shares one bucket with every other caller on the realm, and on a realm
 * whose budget is a request a second a walk at full tilt is the whole budget.
 * Measured on China: at no pause, 78% of batches were refused and the clan
 * drain's own calls were refused alongside them, so the run was slower AND it
 * cost the drain its second.
 */
const BATCH_PAUSE_MS = 1_500;

export enum ClanIdSpacePhase {
  /** The ids we have never heard of, below the highest we know. */
  Gaps = "gaps",
  /** Upward past the highest id we know, looking for the realm's top. */
  Top = "top",
}

/**
 * `found` is both the clans alive and the clans new, and that is by
 * construction rather than by luck: the walk only ever asks about ids it does
 * not already hold or have queued, so there is no third number to confuse it
 * with. The first version asked about every id in the space and reported
 * "alive and not yet written", which on a realm mid-drain reads as a discovery
 * of 8,545 clans when 1,856 were new.
 */
export type ClanIdSpaceProgress = {
  phase: ClanIdSpacePhase;
  cursor: number;
  asked: number;
  found: number;
  stored: number;
  failed: number;
};

export type ClanIdSpaceResult = {
  from: number;
  through: number;
  /** Ids we did not know and therefore asked about. */
  asked: number;
  /** Of those, the ones that are clans. Every one is new to us. */
  found: number;
  /**
   * Of those, the ones that had an identity to write.
   *
   * Reported apart from `found` because the two differ and the gap reads as a
   * bug until you ask what is in it. Measured on Asia, 2026-12-13: 297 found
   * against 179 written, and the 118 are all clans WG answers for with
   * `is_clan_disbanded` true and every other field empty, tag, name, leader
   * and member count alike, which `recordDisbandedClans` declines to insert
   * because a row with no tag can be neither named nor addressed. So the gap
   * is not a loss and not a failure: it is the realm confirming that an id was
   * issued to a clan that has since left nothing behind.
   */
  stored: number;
  /** Ids left unread because their batch kept being refused. */
  failed: number;
  gaveUp: boolean;
};

/**
 * Every clan id we hold or have queued on this realm.
 *
 * Both tables, because they answer different halves of one question: a clan we
 * have written is one we resolved, and a clan still queued is one the seed
 * found and the drain has not reached. Either proves the id exists and either
 * means asking about it buys nothing.
 */
async function knownIds(region: Region): Promise<Set<number>> {
  const clans = clansByRegion[region];
  const queue = clanRefreshQueueByRegion[region];
  const [held, queued] = await Promise.all([
    db.select({ id: clans.id }).from(clans),
    db.select({ id: queue.clanId }).from(queue),
  ]);
  const ids = new Set<number>();
  for (const row of held) ids.add(Number(row.id));
  for (const row of queued) ids.add(Number(row.id));
  return ids;
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The ids of `batch` that are clans, or null when the realm would not say.
 *
 * `strict` is what makes null mean "would not say": without it a refused
 * request comes back as an empty Map, indistinguishable from a hundred ids that
 * are not clans, and the walk would record them as absent for good while
 * reporting success.
 */
async function liveIds(
  region: Region,
  batch: number[],
): Promise<number[] | null> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const infos = await wg.region(region).api.wot.clans.infoBatch({
        clanIds: batch,
        fields: ["tag"],
        strict: true,
      });
      return Array.from(infos.keys());
    } catch (err) {
      const wait = REFUSAL_WAITS_MS[attempt];
      if (wait === undefined) {
        console.error(
          `[clan-id-space-${region}] gave up on a batch of ${batch.length} ` +
            `starting at ${batch[0]}:`,
          err instanceof Error ? err.message : err,
        );
        return null;
      }
      await sleep(wait);
    }
  }
}

/**
 * Walk a realm's clan id space and queue every clan we do not already know.
 *
 * The companion of `seed-clans`, and the same relation `enumerate-tournaments`
 * has to `seed-tournaments`: the seed mirrors what the listing publishes, and
 * this asks the realm directly, because the listing publishes less than exists.
 * `wot/clans/list` pages by offset over an ordering that moves while it is read
 * (`-members_count`, since clans gain and lose members between two pages), so a
 * walk of a few hundred pages drops rows by construction, and on a realm whose
 * drain takes days nothing catches them up.
 *
 * Measured on China, 2026-12-02: the seed had found 31,041 ids of a space that
 * is alive in contiguous centuries to 40,799 and empty from 40,900, so about
 * 9,760 live clans were missing. All 100 of 100 sampled from the ids the
 * clan-history spider had turned up that day answered, which is what settled
 * that these are clans the listing dropped rather than disbanded ones out of a
 * player's past.
 *
 * **It asks only about the ids it does not know**, which is the whole economy of
 * it and was learned the expensive way. Walking the space in contiguous
 * centuries asks about every id in it, and on a seeded realm 83% of those are
 * already held or queued, so the first full run on China spent 436 requests to
 * learn what 70 would have told it. Asked as gaps instead, China's remainder is
 * about 66 requests, which is also what makes this resumable with no cursor to
 * keep. A re-run does not cost ONLY what is still missing, though: only a clan
 * carrying an identity is written, so a tombstone and an id that is no clan at
 * all are both unknown again next run and both are asked again. Measured on
 * Europe, 2027-01-02: 104,796 ids re-asked to recover 63 clans.
 *
 * Two phases, because the two halves are different questions. Below the highest
 * id we know, the unknown ids are gaps in a space that demonstrably holds
 * clans, and they are asked about packed, a hundred unknown ids to a request.
 * Above it, nothing is known at all, so it walks contiguous centuries until five
 * in a row come back empty, which is the realm's top.
 *
 * Writing IS the progress, batch by batch, so the run is interruptible.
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
  const known = await knownIds(region);
  // With no clan known at all there is no realm-shaped place to start, and
  // guessing one would walk an empty space until the stop rule fired. Seed
  // first: one page of `clans/list` is enough to anchor this.
  //
  // Walked rather than spread (`idSpaceAnchors`), which is not a style choice:
  // `Math.min(...known)` put one argument on the stack per id and died with a
  // RangeError above about 125,000 of them, so this threw on Europe's 176,271
  // before the first request and on no other realm. The walk had never run
  // there at all, which this project had recorded as a decision.
  const anchors = idSpaceAnchors(known);
  const anchorHi = anchors?.hi;
  const from = options.from ?? anchors?.lo;
  if (from === undefined || anchorHi === undefined) {
    throw new Error(
      `[clan-id-space-${region}] no clan known on this realm, so the id space ` +
        `has no anchor: run \`seed-clans ${region}\` first, or pass --from.`,
    );
  }

  let asked = 0;
  let found = 0;
  let stored = 0;
  let failed = 0;
  let consecutiveFailures = 0;
  let through = from;
  let gaveUp = false;

  /**
   * Ask about one batch, and answer with WHAT WAS LEARNED rather than with a
   * verdict: the ids that are clans, or null when the realm would not say.
   *
   * Three outcomes, never two. A batch that came back empty and a batch that
   * was refused are both "no clans here" and mean opposite things, so a caller
   * deciding whether it has reached the realm's top has to be able to tell
   * them apart. Collapsing them into one boolean is what this function did
   * first, under a comment at the call site claiming it did not.
   */
  const run = async (
    phase: ClanIdSpacePhase,
    batch: number[],
  ): Promise<number[] | null> => {
    const live = await liveIds(region, batch);
    through = Math.max(through, batch[batch.length - 1]);
    if (live === null) {
      failed += batch.length;
      consecutiveFailures += 1;
      if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) gaveUp = true;
    } else {
      consecutiveFailures = 0;
      asked += batch.length;
      found += live.length;
      // WRITES the clans rather than queueing them, and that is the whole
      // economy of enumerating a realm the size of Europe.
      //
      // Queued instead, these ids go to `clan-refresh-cron`, which drains five
      // a tick and pays the portal three times per clan (languages, members,
      // events). Europe's 109,709 found clans are then about 2,400 clans an
      // hour of pure portal, which IS the whole portal, so the backfill gets
      // nothing for the two days it takes to drain: a continuous consumer
      // starving a bursty one, the 2026-12-10 failure exactly.
      //
      // `skipPortal` writes what the documented API already answered, so the
      // clan is in the catalogue at once and its FIRST full read is scheduled
      // by `CLAN_CADENCE_MS` off the member count this very response carries.
      // A thirty-member clan is read within the day, a one-member clan inside
      // a fortnight, and the rotation is never interrupted.
      //
      // The second request per batch is deliberate: this one asks for `tag`
      // alone and that one for the whole row, where folding them would mean
      // splitting the repository's single write path. Two requests inside a
      // 1,500 ms pause is 1.3 rps against Europe's 24, so the cost is nil and
      // the walk's wall-clock is unchanged.
      if (live.length > 0) {
        const written = await refreshClansByIdsBatch(region, live, {
          skipPortal: true,
        });
        // The living ones, which is what the call answers with. A disbanded
        // clan that still carries a tag is written too and is not counted here,
        // so `stored` is a floor: the number this walk put in the catalogue
        // under a name a reader could search for.
        stored += written.size;
      }
    }
    options.onProgress?.({
      phase,
      cursor: batch[0],
      asked,
      found,
      stored,
      failed,
    });
    await sleep(BATCH_PAUSE_MS);
    return live;
  };

  const budgetSpent = (): boolean =>
    options.limit !== undefined && asked + failed >= options.limit;

  const ceiling = options.to ?? Number.POSITIVE_INFINITY;

  // Phase one: the holes below the top we already know.
  const gaps: number[] = [];
  for (let id = from; id <= Math.min(anchorHi, ceiling); id += 1) {
    if (!known.has(id)) gaps.push(id);
  }
  for (let i = 0; i < gaps.length && !gaveUp && !budgetSpent(); i += BATCH) {
    await run(ClanIdSpacePhase.Gaps, gaps.slice(i, i + BATCH));
  }

  // Phase two: upward, until the realm stops answering. Everything here is
  // unknown by definition, so a contiguous century is already packed.
  let emptyRun = 0;
  for (
    let cursor = Math.max(from, anchorHi + 1);
    cursor <= ceiling &&
    emptyRun < EMPTY_BATCHES_TO_STOP &&
    !gaveUp &&
    !budgetSpent();
    cursor += BATCH
  ) {
    const batch = Array.from({ length: BATCH }, (_, i) => cursor + i).filter(
      (id) => id <= ceiling && !known.has(id),
    );
    if (batch.length === 0) continue;
    // Only a century the realm ANSWERED about, with nothing in it, counts
    // towards the stop rule. A refusal resets the run, because we learned
    // nothing and therefore cannot be at the realm's top: read as an empty
    // century it would end the walk here and report a clean finish, which is
    // the one failure this walk must never have.
    const alive = await run(ClanIdSpacePhase.Top, batch);
    emptyRun = alive === null || alive.length > 0 ? 0 : emptyRun + 1;
  }

  return { from, through, asked, found, stored, failed, gaveUp };
}
