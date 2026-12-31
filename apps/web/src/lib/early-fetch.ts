/**
 * Start a fetch before the guard that decides whether its page survives, and
 * keep its failure until the await.
 *
 * A server component that awaits its calls one at a time pays their SUM. The
 * fix is to start them together and await them later, which the player page's
 * battles panel already does. What stops the rest of that page doing the same
 * is the guards between: the detail it awaits first can send the render to
 * `notFound()`, to a redirect or to the locked-account view, and a promise
 * started before one of those and never awaited rejects with nobody listening.
 * Node reports that as an unhandled rejection, away from the line that caused
 * it, on the paths that are hardest to reproduce.
 *
 * So the rejection is CAUGHT at the start and re-thrown at the await, which is
 * the one place that knows what a failure means there (a 404 that owes
 * `notFound()`, a 500 that owes a throw). A call whose failure is already an
 * answer, `.catch(() => null)` on a panel most players have nothing for, needs
 * none of this and is started as a plain promise.
 *
 * The marker is a module-private symbol, so no payload can carry it and be
 * mistaken for a failure, whatever shape an endpoint answers with.
 */
const FAILURE = Symbol("early-fetch failure");

/** A value, or the failure that `settle` will re-throw. */
export type Settled<T> = T | { readonly [FAILURE]: unknown };

/** Start `promise` now, holding any rejection for `settle`. */
export function startEarly<T>(promise: Promise<T>): Promise<Settled<T>> {
  return promise.then(
    (value) => value,
    (error: unknown) => ({ [FAILURE]: error }) as Settled<T>,
  );
}

/** Unwrap what `startEarly` held, re-throwing the rejection it caught. */
export function settle<T>(value: Settled<T>): T {
  if (typeof value === "object" && value !== null && FAILURE in value) {
    throw (value as { readonly [FAILURE]: unknown })[FAILURE];
  }
  return value as T;
}
