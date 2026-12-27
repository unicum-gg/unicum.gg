import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Start work that OUTLIVES the request which asked for it, without that
 * request staying reachable from it.
 *
 * WHY. Bounding how long a caller waits (see `./deadline`) was always half the
 * answer, and the half it was missing cost the site every web worker it has.
 * `withDeadline` ends the WAIT and deliberately lets the work run on, which is
 * right: the work records what it fetched, so the retry it invites lands on
 * warm data. What nothing accounted for is that an abandoned wait still holds
 * the whole request.
 *
 * Two mechanisms do that, and both have to be undone or neither helps.
 *
 * The first is the async context. Next serves every request inside an
 * `AsyncLocalStorage` run, so a promise created while rendering carries that
 * store on its `kResourceStore` slot, and the store carries the request, its
 * response and the rendered payload. Measured on a worker 168 seconds old on
 * 2026-12-27: 12,194 live promises, 5,059 of them still unsettled, 2,202
 * suspended async frames (161 of them inside Drizzle's `queryWithCache`, one
 * live SQL statement each), and 167 live `IncomingMessage` objects, every one
 * of them already `complete`. By 47 minutes that last figure was 2,144, all
 * complete, 98% already destroyed, which at roughly half a megabyte of page
 * each is most of a 1,278 MiB heap ceiling. No container was to blame: the
 * largest single object in the heap retained 29 MiB of 428.
 *
 * The second is the reaction list. A promise retains every reaction registered
 * on it until it settles, and `Promise.race` cannot withdraw the one it
 * registered when the timeout wins. So even work started in a clean context is
 * pulled back into the request by the very act of waiting on it with a
 * deadline.
 *
 * Both were measured rather than reasoned about, on node 22.13 (production
 * runs 22.23), by holding a store behind a `WeakRef`, abandoning the wait, and
 * forcing a full collection while the work was still in flight:
 *
 *   today's code (deadline on a promise made in-request)   store RETAINED
 *   work started through a detached snapshot                store RETAINED
 *   unsubscribing waiter, subscription made in-request      store RETAINED
 *   unsubscribing waiter, subscription made detached        store COLLECTED
 *
 * Which is why `start` is where the boundary sits rather than the returned
 * handle: EVERYTHING that attaches itself to the work (the `then` that records
 * the outcome, any `finally` the caller chains inside `start`) must be created
 * on this side of it. A caller that chains onto the handle afterwards has
 * re-entered its own context and holds only what it is still waiting for,
 * which is the point.
 *
 * It does NOT cancel anything. A detached assembly still runs, still writes to
 * Redis and still publishes its payload, so the next reader finds it warm. The
 * only thing it stops holding is the reader who already left.
 */

/**
 * The async context to start work from, captured when this module is first
 * evaluated.
 *
 * `AsyncLocalStorage.snapshot()` records the context of the instant it is
 * called, so WHEN this module loads decides what "detached" means. Loaded at
 * boot it captures a context with no stores at all, which is the whole
 * contract. Loaded lazily inside the first request it would capture THAT
 * request, which is worse than the bug: every later assembly would run under a
 * stranger's work store and keep that one request alive for the life of the
 * process.
 *
 * `apps/web/src/instrumentation.ts` therefore imports this module in
 * `register()`, which Next runs to completion before it serves anything, and
 * does so above its `RUN_CRONS` early return so a web instance that runs no
 * crons is covered too. `apps/worker` reaches it through its own boot.
 *
 * Forcing a root context instead of capturing one is not available: measured on
 * node 22.13, 24.15 and 26.13, an `AsyncResource` built with
 * `triggerAsyncId: 1` still sees the store of the request that built it, both
 * synchronously and across a tick, so the modern snapshot API is used here and
 * the load order is what carries the guarantee.
 */
const startFromBoot = AsyncLocalStorage.snapshot();

type Outcome<T> = { ok: true; value: T } | { ok: false; error: unknown };

/** Work in flight that a caller may wait for and walk away from. */
export interface DetachedWork<T> {
  /**
   * Resolves with the work's result, or with null once `ms` has passed.
   *
   * A caller that times out is removed from the subscriber list, so nothing of
   * its request stays reachable from the work. Rejects if the work rejects,
   * which is what the callers of `withDeadline` already expected.
   */
  wait(ms: number): Promise<T | null>;
  /** Whether the work has already finished, for a caller deciding whether it
   * is worth waiting at all. */
  readonly settled: boolean;
}

/**
 * Run `start` outside any request's async context and hand back a handle.
 *
 * `start` is invoked synchronously, so a caller holding the handle also holds
 * the work, and chaining inside `start` is how a producer publishes its own
 * result (see `assemblePlayerDetailOnce`). The outcome is kept so a caller
 * arriving after the work has finished is answered without waiting.
 */
export function startDetached<T>(start: () => Promise<T>): DetachedWork<T> {
  const waiters = new Set<(outcome: Outcome<T>) => void>();
  let outcome: Outcome<T> | null = null;

  const release = (settled: Outcome<T>) => {
    outcome = settled;
    for (const waiter of waiters) waiter(settled);
    waiters.clear();
  };

  startFromBoot(() => {
    let work: Promise<T>;
    try {
      work = start();
    } catch (error) {
      release({ ok: false, error });
      return;
    }
    work.then(
      (value) => release({ ok: true, value }),
      (error) => release({ ok: false, error }),
    );
  });

  return {
    get settled() {
      return outcome !== null;
    },
    wait(ms: number): Promise<T | null> {
      const already = outcome;
      if (already) {
        return already.ok
          ? Promise.resolve(already.value)
          : Promise.reject(already.error);
      }
      return new Promise<T | null>((resolve, reject) => {
        let timer: NodeJS.Timeout | undefined;
        const waiter = (settled: Outcome<T>) => {
          clearTimeout(timer);
          if (settled.ok) resolve(settled.value);
          else reject(settled.error);
        };
        // Unreffed so a pending deadline never holds the process open at
        // shutdown, as `expireAfter` already did.
        timer = setTimeout(() => {
          waiters.delete(waiter);
          resolve(null);
        }, ms);
        timer.unref?.();
        waiters.add(waiter);
      });
    },
  };
}
