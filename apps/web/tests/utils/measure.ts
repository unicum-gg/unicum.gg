/**
 * What the site is held to, and how a test measures it.
 *
 * Two kinds of figure live here and they are not interchangeable.
 *
 * **A duration is not portable.** `LATENCY` is wall-clock, so it carries the
 * machine, the network and the database's load at the instant it was taken.
 * `scripts/bench-budgets.ts` records what that costs on this project: two clean
 * runs of the same build disagreed by up to 37%, and a table lowered from one
 * of them failed eight endpoints on the next. So a latency assertion belongs on
 * a FLOOR nobody should ever cross rather than on the current reading, and a
 * rise has to be re-measured before it is believed.
 *
 * **A count is portable.** How many statements a request issues, and how much
 * CPU it burns, are the same on any machine under any load, because they count
 * what the code asks for instead of how long the answer took. That is the half
 * a test can hold to a fixed number, and it is the half that explains a slow
 * endpoint: a read issued per row pays its round trip every time, which a warm
 * timing cannot see.
 *
 * Both are needed. The duration says whether a reader waited; the count says
 * why, and is the only one that fails the same way twice.
 */

/**
 * Wall-clock ceilings, in milliseconds.
 *
 * `INSTANT` is the project's stated target for every endpoint and is therefore
 * aspirational rather than current: measured in production on 2026-12-28 the
 * busiest endpoint averaged 1,291ms. The others are the bands an endpoint is
 * classified into while that gap is closed, so a test says which band a route
 * belongs to instead of carrying a number that drifts.
 */
export const LATENCY = {
  /** The target: a read a reader experiences as immediate. */
  INSTANT: 100,
  /** One indexed read plus its serialization. */
  FAST: 250,
  /** Several reads, or one aggregate over a materialized table. */
  NORMAL: 600,
  /** Anything reaching Wargaming, or a cold per-entity assembly. */
  SLOW: 2000,
} as const;

/**
 * Time one call.
 *
 * Returns the elapsed milliseconds and prints them, so a run that passes still
 * says what it measured: a test that only speaks when it fails leaves nobody
 * able to tell a figure that is comfortably inside its band from one sitting a
 * millisecond under it.
 */
export async function measure(
  name: string,
  fn: () => Promise<unknown>,
): Promise<number> {
  const start = performance.now();
  await fn();
  const ms = Math.round(performance.now() - start);
  console.log(`  ${name}: ${ms}ms`);
  return ms;
}

/**
 * Time a call several times and keep the FASTEST.
 *
 * The fastest rather than the median, for the reason `bench-budgets` gives: a
 * median carries whatever else the database was doing at that instant, where
 * the fastest of a few warm samples is the closest this environment gets to the
 * code's own cost. It is still not production's figure, and nothing here should
 * be read as one.
 */
export async function measureBest(
  name: string,
  fn: () => Promise<unknown>,
  samples = 3,
): Promise<number> {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < samples; i += 1) {
    const start = performance.now();
    await fn();
    best = Math.min(best, performance.now() - start);
  }
  const ms = Math.round(best);
  console.log(`  ${name}: ${ms}ms (best of ${samples})`);
  return ms;
}
