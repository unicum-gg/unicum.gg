/**
 * What paces a deliberate Marks of Excellence sweep, and what stops it.
 *
 * Its own module, and deliberately importing nothing: the pass itself is a
 * portal call and a claim against the players table, so the only part of it a
 * test can read is the arithmetic, and that arithmetic is the whole safety
 * property. It lives beside `refresh-policy` and `stronghold-policy` because it
 * is the same kind of thing, a cadence written down once so the job and the
 * report cannot disagree about it.
 */

/**
 * Accounts claimed per round.
 *
 * Small, because the claim is one scan of the players table and the pass spends
 * seconds per account: a bigger round would only mean a staler list by the time
 * its tail is read.
 */
export const MARK_SWEEP_CLAIM = 50;

/**
 * Pause between two portal reads, in milliseconds.
 *
 * The limiter already paces us and this is the second brake on top of it, the
 * one the activity survey and the clan id-space walk both carry. The arithmetic
 * it comes from: the Chinese portal bucket is offered 1 rps per egress lane
 * over two lanes, and the clan rotation was measured carrying about 0.7 of
 * that, so a pass at one read a second IS the remainder and the rotation would
 * be queueing behind it. Two seconds leaves the realm half of what is spare,
 * which is what makes this affordable in addition to the rotation rather than
 * taken off it. Measured on China on 2026-12-30: 50 accounts in 161s, 0
 * refusals, with the rotation at 32,327 of 32,327 on time throughout.
 */
export const MARK_SWEEP_PAUSE_MS = 2_000;

/**
 * The share of a realm's living clans past their OWN due date at which a sweep
 * stands down.
 *
 * Past-their-own-due-date is the only honest health metric under the tiered
 * cadence, and the reason it is checked from inside the pass rather than
 * watched by hand is written in this project's own history: a sweep was
 * switched on on 2026-12-10 and again on 2026-12-13, and both times a person
 * noticed and took it back out. Measured on 2026-12-30 with nothing running,
 * China sits at 0 of 32,327, and the worst reading recorded while the
 * tournament seed ran was 20 of 32,318, so 0.06%: five percent is roughly
 * eighty times that, well clear of ordinary churn and still reached long before
 * the rotation is in any trouble.
 */
export const MARK_SWEEP_STAND_DOWN_SHARE = 0.05;

/**
 * Whether the realm's clan rotation has fallen far enough behind that the sweep
 * must stop.
 *
 * A realm with no clans tracked cannot be judged and is never a reason to stop,
 * which is what the `tracked` guard says: read as 0/0 the division is NaN, and
 * every comparison against NaN is false, so the guard is about saying the
 * intent rather than about the arithmetic. The comparison is strict, so a realm
 * sitting exactly on the threshold carries on.
 */
export function shouldStandDown(overdue: number, tracked: number): boolean {
  if (tracked <= 0) return false;
  return overdue / tracked > MARK_SWEEP_STAND_DOWN_SHARE;
}

/**
 * How many accounts the next round may claim.
 *
 * `undefined` is the documented "no limit" and must not become NaN, which is
 * what a mistyped `--limit` hands this (`numberArg` answers undefined for a
 * flag with no value, precisely so it reads as the default). A limit already
 * met returns zero rather than a negative number, so the caller's loop
 * condition and this agree on when the pass is over instead of claiming
 * backwards and asking the database for `LIMIT -3`.
 */
export function markSweepClaimSize(
  limit: number | undefined,
  done: number,
): number {
  if (limit === undefined) return MARK_SWEEP_CLAIM;
  return Math.max(0, Math.min(MARK_SWEEP_CLAIM, limit - done));
}
