import { PerformanceObserver, monitorEventLoopDelay } from "node:perf_hooks";
import { getHeapStatistics } from "node:v8";

// Event-loop lag monitor. The site's outages present as `/api/health` (a trivial
// synchronous handler) timing out for many seconds, which can only mean the
// event loop was blocked long enough that the server could not even `accept()`
// the health probe's connection. That blocking has never reproduced locally
// (load tests keep the loop responsive under a 300-concurrent cold-render flood
// with Redis at its ceiling and every core pinned), so it is environmental and
// needs to be caught in prod to be diagnosed. This logs, once per window, the
// worst loop stall seen, giving the next incident a real cause instead of a
// guess. It only observes: no behaviour change, negligible cost.
//
// **What the line carries, and why RSS alone was not enough.** It shipped with
// RSS so a GC-pause stall could be told from a pure CPU stall, and RSS cannot
// actually tell them apart: every worker here sits near its `max_memory_restart`
// whether or not it is collecting, because the hot tier and the catalogues are
// supposed to fill it. What separates the two is how much of the HEAP is spoken
// for against the ceiling `--max-old-space-size` sets, and how much of the
// window was spent collecting. A worker whose heap runs at 95% of its ceiling
// collects continuously to stay under it, and that is CPU the renders never see
// and wall-clock the reader does.
//
// The sentinel counts these lines by `/event-loop-lag/` alone
// (`apps/sentinel`), so fields may be appended without touching its reading.
let started = false;

/** One window's worth of what the loop and the heap were doing. */
export type StallReading = {
  /** Worst loop delay in the window. */
  maxMs: number;
  p99Ms: number;
  meanMs: number;
  windowMs: number;
  rssMiB: number;
  /** Heap spoken for, against the ceiling `--max-old-space-size` sets. */
  heapUsedMiB: number;
  heapLimitMiB: number;
  /** Wall-clock spent in garbage collection during the window. */
  gcMs: number;
};

/** A percentage of a total, or null when the total says nothing. */
function share(part: number, total: number): number | null {
  if (!Number.isFinite(total) || total <= 0) return null;
  return (part / total) * 100;
}

/**
 * The line a stall writes.
 *
 * Its own function so the format can be tested: the monitor around it installs
 * a timer and an observer, which a unit test must not do.
 */
export function stallLine(r: StallReading): string {
  const pct = (part: number, total: number): string => {
    const s = share(part, total);
    return s === null ? "" : ` ${s.toFixed(0)}%`;
  };
  return [
    "[event-loop-lag] stall:",
    `max=${r.maxMs.toFixed(0)}ms`,
    `p99=${r.p99Ms.toFixed(0)}ms`,
    `mean=${r.meanMs.toFixed(0)}ms`,
    `window=${r.windowMs / 1000}s`,
    `rss=${r.rssMiB.toFixed(0)}MiB`,
    `heap=${r.heapUsedMiB.toFixed(0)}/${r.heapLimitMiB.toFixed(0)}MiB${pct(r.heapUsedMiB, r.heapLimitMiB)}`,
    `gc=${r.gcMs.toFixed(0)}ms${pct(r.gcMs, r.windowMs)}`,
  ].join(" ");
}

const MIB = 1048576;

export function startEventLoopLagMonitor({
  thresholdMs = 1000,
  windowMs = 5000,
}: { thresholdMs?: number; windowMs?: number } = {}): void {
  if (started) return;
  started = true;

  const h = monitorEventLoopDelay({ resolution: 20 });
  h.enable();

  // Accumulated rather than sampled, because a collection that ran long is
  // exactly the event a reading taken between two of them misses.
  let gcMs = 0;
  const gc = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) gcMs += entry.duration;
  });
  gc.observe({ entryTypes: ["gc"] });

  const timer = setInterval(() => {
    const maxMs = h.max / 1e6; // histogram is in nanoseconds
    const windowGcMs = gcMs;
    gcMs = 0;
    if (maxMs >= thresholdMs) {
      const heap = getHeapStatistics();
      console.warn(
        stallLine({
          maxMs,
          p99Ms: h.percentile(99) / 1e6,
          meanMs: h.mean / 1e6,
          windowMs,
          rssMiB: process.memoryUsage().rss / MIB,
          heapUsedMiB: heap.used_heap_size / MIB,
          heapLimitMiB: heap.heap_size_limit / MIB,
          gcMs: windowGcMs,
        }),
      );
    }
    h.reset();
  }, windowMs);

  // Never keep the process alive for the monitor alone.
  timer.unref();
}
