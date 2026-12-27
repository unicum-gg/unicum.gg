import { startDetached } from "./detached";

/**
 * Bound how long a caller WAITS, without cancelling what it waited for.
 *
 * The work keeps running and still writes what it fetched, so the next caller
 * finds it warm. What the deadline ends is the caller's wait: on 2026-09-15 a
 * player-detail request ran for 1373 seconds (23 minutes) holding its whole
 * payload, which exhausted the V8 heap and took every web worker down with it.
 * Cloudflare had already cut the connection at 100s, so nobody was still
 * listening for the answer we were killing ourselves to produce.
 *
 * This file used to claim the deadline ended "the caller's hold on memory" as
 * well, and that was false. Ending a wait releases nothing on its own: the work
 * carries the request's async context, and the reaction a race registers on it
 * cannot be withdrawn, so an abandoned wait went on holding the whole request
 * until the work finished. `./detached` is where that is undone and where the
 * measurements are; everything here is a thin wrapper over it, which is why
 * this takes a FUNCTION rather than a promise. A promise handed in has already
 * been created in the caller's context and cannot be rescued.
 */

/**
 * Run `start` detached and await it for at most `ms`, resolving to null
 * instead of waiting longer.
 *
 * Rejects if the work rejects before the deadline, as racing it did. Past the
 * deadline a failure is nobody's to report, so it is absorbed rather than left
 * to surface as an unhandled rejection.
 */
export async function withDeadline<T>(
  start: () => Promise<T>,
  ms: number,
): Promise<T | null> {
  return startDetached(start).wait(ms);
}
