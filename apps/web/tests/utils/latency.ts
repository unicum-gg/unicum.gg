import { sql } from "drizzle-orm";

import { db } from "@unicum.gg/core/db";

/**
 * Measure the round trip to the database, so a timing can be read as the code's
 * own cost rather than as a reading of where the test happens to be sitting.
 *
 * **This is what makes a duration portable.** `scripts/bench-budgets.ts`
 * records the problem it solves: the bench runs 32ms away from the production
 * database, so every statement an endpoint issues in series adds 32ms that
 * production, on the same host as its database, does not pay, and nothing doing
 * more than two sequential reads can ever show under the 100ms target. Measured
 * from the host itself, the same code would read entirely differently. Neither
 * figure is the code's cost; the difference between them is pure geography.
 *
 * Subtracting `statements x latency` removes that geography. Paired with the
 * statement tally, which says how many round trips a piece of work actually
 * made, it turns a reading taken anywhere into one comparable with a reading
 * taken anywhere else.
 */

/** One probe of the connection, in milliseconds. */
async function probe(): Promise<number> {
  const start = performance.now();
  await db.execute(sql`SELECT 1`);
  return performance.now() - start;
}

export type Latency = {
  /** The figure to subtract per round trip. */
  readonly medianMs: number;
  /** Every sample, so a run can show its own spread. */
  readonly samplesMs: readonly number[];
};

/**
 * Probe the connection a few times and keep the MEDIAN.
 *
 * The median rather than the mean, which is the one change made to the obvious
 * approach: a single network hiccup or a GC pause moves a mean of ten samples
 * and leaves the median where it was, and what is wanted here is the trip this
 * connection usually takes, not the worst one it took once.
 *
 * The first sample is discarded. It carries the connection's own handshake,
 * which a warm request never pays again, so leaving it in would inflate the
 * figure subtracted from every measurement after it.
 */
export async function measureLatency(samples = 9): Promise<Latency> {
  await probe();
  const taken: number[] = [];
  for (let i = 0; i < samples; i += 1) taken.push(await probe());
  const sorted = [...taken].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const medianMs =
    sorted.length % 2 === 0
      ? (sorted[mid - 1]! + sorted[mid]!) / 2
      : sorted[mid]!;
  return { medianMs, samplesMs: taken };
}

/**
 * What a timing says once the round trips are taken out of it.
 *
 * `netMs` is a FLOOR on the code's own cost rather than the cost itself, and
 * the reason is worth knowing before reading one: statements issued in parallel
 * share a single round trip in wall-clock, so subtracting one per statement
 * removes more than was really spent whenever a loader fans out. On a path that
 * issues one statement, which is what the three cases in `tests/perf/queries`
 * measure, the two are the same number.
 */
export type NetTiming = {
  readonly totalMs: number;
  readonly statements: number;
  readonly networkMs: number;
  readonly netMs: number;
};

export function net(
  totalMs: number,
  statements: number,
  latency: Latency,
): NetTiming {
  const networkMs = statements * latency.medianMs;
  return {
    totalMs: Math.round(totalMs),
    statements,
    networkMs: Math.round(networkMs),
    netMs: Math.max(0, Math.round(totalMs - networkMs)),
  };
}

/** A one-line summary, printed whether the assertion passes or fails. */
export function describeNet(name: string, t: NetTiming): string {
  return `  ${name}: ${t.netMs}ms net (${t.totalMs}ms total − ${t.networkMs}ms over ${t.statements} round trip${t.statements === 1 ? "" : "s"})`;
}
