import { eq, sql } from "drizzle-orm";
import {
  clanDueAtSql,
  clansByRegion,
  MARK_SWEEP_PAUSE_MS,
  markSweepClaimSize,
  shouldStandDown,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";
import { retryOnTransientDb } from "../db/transient";
import {
  countUnreadMarkCandidates,
  findUnreadMarkCandidates,
  refreshPlayerMarks,
} from "./mark-refresh";

/**
 * Reads the Marks of Excellence of the accounts nobody has ever looked up, on a
 * realm whose cron will not.
 *
 * `marks-refresh-cron` loops `regionsWith(RegionCapability.PlayerPortalSweep)`,
 * and China deliberately does not carry it: that capability is the PORTAL half
 * of a player sweep, so it shares its second with `clans.members` and
 * `clans.events`, which are the clan rotation. The consequence is that the
 * realm's board can only ever rank the accounts a reader happened to open, and
 * on 2026-12-30 that was 92 rows against 50,892 accounts over the board's own
 * floor that have played in the last ninety days. The backfill beside this one
 * cannot help either: it folds marks an earlier read already stored, and China
 * has none, because the portal refused every call it was ever sent until
 * `REGION_PORTAL_LANGUAGE` landed.
 *
 * So it is the same shape as `surveyAccountActivity` one bucket over, and for
 * the same reason: a pass over a whole realm, sharing a budget with that
 * realm's rotation, run by hand and paced rather than fast. Resumable with no
 * cursor to keep, since the claim it walks is "accounts holding no marks row"
 * and every answered account gets one, zero marks included.
 *
 * Everything it asks the database for waits out a connection that stops
 * answering (`retryOnTransientDb`), which is the one thing a pass of this
 * length needs and a cron tick does not: the first run on China ended after
 * 25,383 accounts on a single `read ETIMEDOUT` and then sat dead for nineteen
 * hours, where a tick that dies is absorbed by the next one.
 */
export type MarkSweepProgress = {
  /** Accounts the portal answered for, each of which now holds a row. */
  read: number;
  /** Accounts the portal would not answer for, left for a later pass. */
  refused: number;
  /** Candidates still unread at the last claim, so the report can say how far
   * through the realm this is rather than only how much it did. */
  remaining: number;
  /** Whether the pass stood down on the clan rotation rather than finishing. */
  stoodDown: boolean;
  /** Statements the database refused and then answered. Reported rather than
   * swallowed: over several hours it is the difference between a pass that ran
   * clean and one that spent a minute of every hour waiting for the network,
   * which is a reading about this machine that nothing else would give. */
  recovered: number;
};

/**
 * Consecutive accounts the portal may refuse before the pass gives up.
 *
 * A refusal is ordinary, the read fails open by design, and a run of them is
 * the portal having stopped answering: walking the rest of a realm one refusal
 * at a time would spend its budget to learn nothing. Not in the shared policy
 * beside the pacing because it is about this loop's own patience rather than
 * about what the realm can carry.
 */
const MAX_CONSECUTIVE_REFUSALS = 15;

/** Accounts between two readings of the clan rotation's health. The reading is
 * one aggregate over the clans table, so it is paid once per round rather than
 * per account. */
const GUARD_EVERY = 50;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/** How many living clans are past their own due date, and how many there are. */
async function clanBacklog(
  region: Region,
): Promise<{ overdue: number; tracked: number }> {
  const clans = clansByRegion[region];
  const dueAt = clanDueAtSql(clans.lastRefreshedAt, clans.membersCount);
  const [row] = await db
    .select({
      overdue: sql<number>`count(*) FILTER (WHERE ${dueAt} <= NOW())::int`,
      tracked: sql<number>`count(*)::int`,
    })
    .from(clans)
    .where(eq(clans.isDisbanded, false));
  return { overdue: row?.overdue ?? 0, tracked: row?.tracked ?? 0 };
}

export async function sweepPlayerMarks(
  region: Region,
  opts: {
    limit?: number;
    pauseMs?: number;
    onProgress?: (p: MarkSweepProgress) => void;
  } = {},
): Promise<MarkSweepProgress> {
  const pause = opts.pauseMs ?? MARK_SWEEP_PAUSE_MS;
  const progress: MarkSweepProgress = {
    read: 0,
    refused: 0,
    remaining: 0,
    stoodDown: false,
    recovered: 0,
  };
  let consecutiveRefusals = 0;
  let sinceGuard = 0;

  /**
   * Anything that touches the database, waited out rather than thrown.
   *
   * Around the whole of `refreshPlayerMarks` rather than its three writes one
   * by one, which costs a second portal request when a write times out after
   * the read: the writes are upserts, so repeating them changes nothing, and
   * one extra request per blip against one lost pass of several days is not a
   * trade worth thinking about twice. Said on the console as well as counted,
   * because the minute it waits is otherwise a silent gap between two log
   * lines that each look healthy.
   */
  const waited = <T>(run: () => Promise<T>): Promise<T> =>
    retryOnTransientDb(run, {
      onRetry: (attempt, delayMs, err) => {
        progress.recovered += 1;
        console.warn(
          `[sweep-marks-${region}] database not answering (attempt ${attempt}), ` +
            `waiting ${delayMs / 1000}s: ${err instanceof Error ? err.message : String(err)}`,
        );
      },
    });

  while (opts.limit === undefined || progress.read + progress.refused < opts.limit) {
    const left = markSweepClaimSize(opts.limit, progress.read + progress.refused);
    const candidates = await waited(() => findUnreadMarkCandidates(region, left));
    if (candidates.length === 0) break;
    // Once per round rather than per account: it is a scan of the players table
    // (0.2 to 1.1s), and what it answers moves by fifty at most between two
    // rounds, so paying for it every two seconds would buy nothing.
    progress.remaining = await waited(() => countUnreadMarkCandidates(region));

    for (const candidate of candidates) {
      if (sinceGuard >= GUARD_EVERY) {
        sinceGuard = 0;
        const { overdue, tracked } = await waited(() => clanBacklog(region));
        if (shouldStandDown(overdue, tracked)) {
          progress.stoodDown = true;
          return progress;
        }
      }
      if (await waited(() => refreshPlayerMarks(region, candidate))) {
        progress.read += 1;
        consecutiveRefusals = 0;
      } else {
        progress.refused += 1;
        consecutiveRefusals += 1;
        if (consecutiveRefusals >= MAX_CONSECUTIVE_REFUSALS) return progress;
      }
      sinceGuard += 1;
      opts.onProgress?.(progress);
      await sleep(pause);
    }
  }

  return progress;
}
