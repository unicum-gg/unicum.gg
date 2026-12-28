/**
 * Drive a burst of concurrent requests and report what came back.
 *
 * **Why throughput rather than latency.** An endpoint on this site answers in 1
 * to 24ms at best and averages 1,291ms in production (measured 2026-12-28), so
 * what a reader waits for is almost entirely QUEUE: the code is fast and the
 * machine is at 2.2% idle. A single timed call cannot see that, because it is
 * the one request not waiting behind anything. Sustained successful requests
 * per second can, and it is the figure "instant" actually means: a system is
 * only instant while demand stays under capacity.
 *
 * Hand-rolled rather than autocannon, which the reference implementation of
 * this uses, because the question here is how many answers came back per second
 * and that needs a counter rather than a latency histogram. One less dependency
 * to install before a test can run.
 */

export type BurstResult = {
  /** Requests that answered 2xx. */
  readonly ok: number;
  /** Requests that answered, with any other status, keyed by status. */
  readonly byStatus: Readonly<Record<number, number>>;
  /** Requests that never answered (socket error, abort). */
  readonly failed: number;
  /** How long the burst actually ran, in seconds. */
  readonly seconds: number;
  /** Successful answers per second, which is what a budget is set on. */
  readonly okPerSecond: number;
};

export type BurstOptions = {
  /** How many requests are in flight at once. */
  readonly connections?: number;
  /** How long to keep going, in seconds. */
  readonly duration?: number;
  /** Abort a single request past this, so one stall cannot eat the window. */
  readonly timeoutMs?: number;
};

/**
 * Keep `connections` requests in flight against `url` for `duration` seconds.
 *
 * Every worker loops rather than firing a fixed count, so the burst measures
 * what the server can absorb instead of how long a fixed batch took. A non-2xx
 * is recorded and not retried: under load a 429 or a 503 is an answer about
 * capacity, and hiding it behind a retry is what makes a load test lie.
 */
export async function runBurst(
  url: string,
  options: BurstOptions = {},
): Promise<BurstResult> {
  const { connections = 4, duration = 10, timeoutMs = 20_000 } = options;
  const deadline = Date.now() + duration * 1000;
  const byStatus: Record<number, number> = {};
  let ok = 0;
  let failed = 0;

  const worker = async (): Promise<void> => {
    while (Date.now() < deadline) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          signal: ctrl.signal,
          redirect: "manual",
        });
        // The body has to be drained or the connection is not released, and a
        // burst then stalls on the agent's socket pool rather than on the
        // server, which reads as the server being slow.
        await res.arrayBuffer();
        if (res.status >= 200 && res.status < 300) ok += 1;
        else byStatus[res.status] = (byStatus[res.status] ?? 0) + 1;
      } catch {
        failed += 1;
      } finally {
        clearTimeout(timer);
      }
    }
  };

  const started = Date.now();
  await Promise.all(Array.from({ length: connections }, () => worker()));
  const seconds = (Date.now() - started) / 1000;

  return {
    ok,
    byStatus,
    failed,
    seconds,
    okPerSecond: seconds > 0 ? ok / seconds : 0,
  };
}

/** A one-line summary, printed whether the assertion passes or fails. */
export function describeBurst(name: string, r: BurstResult): string {
  const others = Object.entries(r.byStatus)
    .map(([s, n]) => `${s}x${n}`)
    .join(" ");
  return `  ${name}: ${r.okPerSecond.toFixed(1)} ok/s over ${r.seconds.toFixed(0)}s | 2xx ${r.ok}${others ? ` | ${others}` : ""}${r.failed ? ` | failed ${r.failed}` : ""}`;
}
