import { PerfTrace, runWithTrace } from "@unicum.gg/core/lib/perf-trace";

/**
 * Run a route handler's body inside a `PerfTrace` scope and stamp the response
 * with a `Server-Timing` header. This is what was missing: the trace
 * infrastructure existed but nothing ever started a scope, so `traced()` spans
 * recorded nothing. With this, each response carries `total`, `cpu` and any span
 * timings, and one structured `{perf}` log line is emitted — so the per-request
 * CPU cost, the number that sets throughput, is finally observable in production
 * instead of excavated by hand during an incident.
 *
 * Wrap the handler body, not the `GET` export, so the exported
 * `export async function GET` signature stays intact for `next-openapi-gen`'s
 * detection (changing it to a `const` could drop the route from the spec/SDK).
 *
 * Read a response's cost with `curl -sD - <url> | grep -i server-timing` (or the
 * browser Network panel). Measure one request in isolation to read the true
 * per-render CPU (`process.cpuUsage` is process-wide; see PerfTrace).
 */
export async function measured(
  label: string,
  run: () => Promise<Response>,
): Promise<Response> {
  const trace = new PerfTrace(label);
  const res = await runWithTrace(trace, run);
  trace.endRender();
  const headers = new Headers(res.headers);
  headers.set("Server-Timing", trace.serverTiming());
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

/**
 * Run a page's data-loading server component inside a `PerfTrace`, so a render
 * costs a `{perf}` line like an endpoint does.
 *
 * **Applied to the component that LOADS, never to the page's export.** A page
 * exports through `withDictionaries`, which returns the page as a CHILD, and a
 * component's children are rendered by React after it has resolved: a trace
 * opened at the export closes before any of the work it meant to measure has
 * started, and records a few hundred microseconds of nothing. The clan page is
 * the clearest case, its export resolving instantly and `ClanProfileServer`
 * underneath it making seven calls.
 *
 * What it therefore measures is the loading half, which is the same half
 * `measured` captures for a handler: everything up to the JSX being returned.
 * React's own work turning that JSX into a flight payload is not in it, and
 * saying so matters, because this project has already measured that the render
 * is 0.7x to 1.8x the data rather than the multiple an early reading claimed.
 *
 * Labels open on `render ` rather than a method, which is not cosmetic. The
 * handlers' own labels are inconsistent about the `/api` prefix (`measured("GET
 * /{region}/battles")` is an endpoint), so a page and an endpoint of the same
 * path were indistinguishable in the log, and reading them as pages is exactly
 * the mistake this was built to stop making.
 */
export async function measuredRender<T>(
  label: string,
  run: () => Promise<T>,
): Promise<T> {
  const trace = new PerfTrace(`render ${label}`);
  const result = await runWithTrace(trace, run);
  trace.endRender();
  return result;
}
