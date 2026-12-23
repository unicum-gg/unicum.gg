import { and, asc, gt, isNull, sql } from "drizzle-orm";
import { Region, WargamingApiError } from "@unicum.gg/wargaming";
import { db } from "@unicum.gg/core/db";
import { playersByRegion } from "@unicum.gg/shared";
import { getAccountsLastBattleBatch } from "@unicum.gg/core/wargaming/wot/accounts";

/**
 * Asks the realm when each account it holds last played, and writes that and
 * nothing else.
 *
 * It exists because a realm can hold three quarters of a million accounts and
 * know nothing about any of them. China does: 752,441 rows on 2026-12-21, of
 * which 695,225 carry a null `last_battle_at` and 738,563 have never been
 * snapshotted, because its sweep has been off since 2026-12-13 and a row is
 * only written there when a reader opens a page. Every figure the realm
 * publishes about activity is therefore measured over the 7.6% we happen to
 * have looked at, which is a readout of our own page views rather than of the
 * realm. One pass of this turns that into a reading.
 *
 * **It is the cheap half of a sweep, deliberately split off from the dear
 * one.** `account/info` is a real batch endpoint, a hundred accounts to a
 * request, so the whole Chinese population is 7,525 requests; the snapshot the
 * pipeline would take needs `tanks/stats`, which does not batch at all, so it
 * is one request per account and two orders of magnitude more. Running the
 * cheap half alone answers who is worth the dear half before spending any of
 * it, and on a realm reached with a shared key that order is the whole
 * economy.
 *
 * **It writes `last_battle_at` only where the account has no baseline, and
 * that restriction is load-bearing.** The snapshot pipeline decides a player
 * needs reading by comparing the realm's `last_battle_time` against the
 * `last_battle_at` we stored. Writing the current value for an account that
 * already holds snapshots would erase exactly the difference that comparison
 * is looking for, so the next pass would read the account as idle and skip the
 * session we had just learned about. An account with a null `battles` has no
 * baseline to protect and is processed by that pipeline unconditionally, so
 * for those the write is free of consequence. On China that is 738,563 of the
 * 752,441 rows, so the restriction costs the pass almost nothing.
 */
export type ActivitySurveyProgress = {
  /** The account id the last batch ended on, to resume from. */
  cursor: number;
  /** Accounts asked about, including those the realm would not answer for. */
  asked: number;
  /** Rows whose `last_battle_at` this pass wrote. */
  written: number;
  /** Batches the realm refused on the key's quota. */
  refused: number;
  /** Accounts the realm answered for that have played in the last 30 days. */
  active30d: number;
};

/**
 * Accounts per request. WG's own ceiling for `account/info`, and the figure
 * every other batched read here is sized to.
 */
const BATCH = 100;

/**
 * Waits before asking a refused batch again.
 *
 * The transport deliberately does not retry a quota refusal, because its
 * `acquire` sits inside the retry closure so each attempt takes another
 * reservation from the bucket that just refused. A pass run by hand is the one
 * place where waiting IS the cure: nothing is queued behind it, the refusal is
 * a window closing rather than a failure, and asking again a minute later
 * costs one request. Measured on China on 2026-12-21, one paced call a second
 * from one address during the Beijing evening: 7 of 25 answered. Without a
 * wait the same pass would record four fifths of the realm as unreadable.
 */
const REFUSAL_WAITS_MS = [5_000, 15_000, 30_000, 60_000];

/** Consecutive batches that may fail outright before the pass gives up, so a
 * credential that has stopped answering does not make this walk the rest of a
 * realm one refusal at a time. The cursor it reports is where to resume. */
const MAX_CONSECUTIVE_FAILURES = 10;

/**
 * Pause between batches, so the realm's own drain keeps part of its second.
 *
 * The limiter already paces us, and this is the second brake on top of it, for
 * the reason the clan id-space walk carries the same constant: on a realm whose
 * whole budget is about a request a second, a pass at full tilt IS the budget,
 * and the rotation sharing the key gets refused alongside it.
 */
const BATCH_PAUSE_MS = 1_000;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const isQuotaRefusal = (err: unknown): boolean =>
  err instanceof WargamingApiError && err.code === "REQUEST_LIMIT_EXCEEDED";

/**
 * One batch, retried patiently while the realm is refusing on quota.
 *
 * Returns the answer, or null when the batch failed for another reason, which
 * the caller counts rather than treating as "these accounts have never
 * played": the two are indistinguishable downstream and only one of them is
 * true.
 */
async function askBatch(
  region: Region,
  accountIds: number[],
  onRefusal: () => void,
): Promise<Awaited<ReturnType<typeof getAccountsLastBattleBatch>> | null> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await getAccountsLastBattleBatch(region, accountIds);
    } catch (err) {
      if (!isQuotaRefusal(err) || attempt >= REFUSAL_WAITS_MS.length) {
        if (isQuotaRefusal(err)) onRefusal();
        return null;
      }
      onRefusal();
      await sleep(REFUSAL_WAITS_MS[attempt]!);
    }
  }
}

/**
 * Walks `*_players` in account id order and records when each account last
 * played. Resumable with no cursor of its own: `from` is an account id, and the
 * progress line prints the one to resume at.
 *
 * The walk selects on `battles IS NULL` rather than on the date it writes, so
 * it shrinks as SNAPSHOTS land and not as dates do: a second run with no
 * `--from` asks about the same accounts again. That is the right filter for
 * what this pass is for (it is choosing who deserves a first snapshot) and the
 * wrong one for a cadence, which is why this is a deliberate pass rather than a
 * cron. Re-asking is also how an idle account is ever found to have come back,
 * since the only thing that could tell us is another read.
 */
export async function surveyAccountActivity(
  region: Region,
  opts: {
    from?: number;
    limit?: number;
    onProgress?: (p: ActivitySurveyProgress) => void;
  } = {},
): Promise<ActivitySurveyProgress> {
  const players = playersByRegion[region];
  const progress: ActivitySurveyProgress = {
    cursor: opts.from ?? 0,
    asked: 0,
    written: 0,
    refused: 0,
    active30d: 0,
  };
  const thirtyDaysAgo = Date.now() - 30 * 24 * 3600 * 1000;
  let consecutiveFailures = 0;

  while (opts.limit === undefined || progress.asked < opts.limit) {
    // Only the accounts with no baseline, which is both what the pass may
    // safely write (see the type's docblock) and what makes the walk shrink as
    // the realm fills in rather than re-reading what the pipeline maintains.
    const rows = await db
      .select({ accountId: players.accountId })
      .from(players)
      .where(and(isNull(players.battles), gt(players.accountId, progress.cursor)))
      .orderBy(asc(players.accountId))
      .limit(BATCH);
    if (rows.length === 0) break;

    const accountIds = rows.map((r) => r.accountId);
    const answered = await askBatch(region, accountIds, () => {
      progress.refused += 1;
    });
    progress.cursor = accountIds[accountIds.length - 1]!;
    progress.asked += accountIds.length;

    if (!answered) {
      consecutiveFailures += 1;
      if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) break;
      await sleep(BATCH_PAUSE_MS);
      continue;
    }
    consecutiveFailures = 0;

    // A null `last_battle_time` is an account WG holds and nobody has played,
    // which is a real answer and is left as the null it already is rather than
    // written as an epoch date.
    const played = [...answered.entries()].filter(([, info]) => info.last_battle_time > 0);
    if (played.length > 0) {
      const values = sql.join(
        played.map(
          ([accountId, info]) =>
            sql`(${accountId}::bigint, to_timestamp(${info.last_battle_time}))`,
        ),
        sql`, `,
      );
      await db.execute(sql`
        UPDATE ${players} AS p
        SET last_battle_at = v.last_battle_at
        FROM (VALUES ${values}) AS v(account_id, last_battle_at)
        WHERE p.account_id = v.account_id AND p.battles IS NULL`);
      progress.written += played.length;
      progress.active30d += played.filter(
        ([, info]) => info.last_battle_time * 1000 > thirtyDaysAgo,
      ).length;
    }

    opts.onProgress?.(progress);
    await sleep(BATCH_PAUSE_MS);
  }

  return progress;
}
