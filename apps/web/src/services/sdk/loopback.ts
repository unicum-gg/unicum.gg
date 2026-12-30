import { cache } from "react";
import { traced } from "@unicum.gg/core/lib/perf-trace";

import { LOCAL_ROUTES, type LocalRouteModule } from "./local-routes.generated";

// In-process loopback for the SDK, installed on the server (build AND runtime).
//
// The front fetches its own public API through the SDK, server-side included.
// Doing that over HTTP to `127.0.0.1:${PORT}/api` means the one Node process is
// both the HTTP client and the HTTP server for the call: rendering (CPU) and
// serving that self-request fight over the single event loop, so under a cache
// miss the self-connect starves the accept queue and times out (the exact
// self-fetch anti-pattern Vercel warns against). Instead we dispatch a matched
// GET straight to the in-process route handler: same public contract, same
// per-endpoint `unstable_cache`, zero socket, no event-loop contention.
//
//  - **Build** (`next build`): a no-match MUST throw, because a build must never
//    depend on a running API (the deployed one may lag a deploy behind, and the
//    build environment may have none). `buildSafe` catches it and prerenders an
//    empty shell that heals on first revalidation.
//  - **Runtime**: a no-match (or any non-GET, e.g. a mutation) falls back to the
//    real HTTP `fetch`, so nothing the registry can't place silently breaks.
//
// This module is imported only from `app/layout.tsx` (server graph), so the
// route-handler modules never enter a client bundle. `services/sdk` picks the
// implementation up through a global at call time, keeping its own module
// graph client-safe (the browser never has the global, and falls back to plain
// same-origin fetch there).

function matchRoute(
  pathname: string,
): { load: () => Promise<LocalRouteModule>; params: Record<string, string | string[]> } | null {
  const segments = pathname.split("/").filter(Boolean);
  outer: for (const route of LOCAL_ROUTES) {
    const patternSegments = route.pattern.split("/").filter(Boolean);
    const params: Record<string, string | string[]> = {};
    for (let i = 0; i < patternSegments.length; i++) {
      const pattern = patternSegments[i];
      if (pattern.startsWith("[...") || pattern.startsWith("[[...")) {
        const name = pattern.replace(/^\[+\.\.\./, "").replace(/\]+$/, "");
        params[name] = segments.slice(i).map(decodeURIComponent);
        return { load: route.load, params };
      }
      const segment = segments[i];
      if (segment === undefined) continue outer;
      if (pattern.startsWith("[")) {
        params[pattern.slice(1, -1)] = decodeURIComponent(segment);
      } else if (pattern !== segment) {
        continue outer;
      }
    }
    if (patternSegments.length !== segments.length) continue;
    return { load: route.load, params };
  }
  return null;
}

/**
 * What a page spends on its own API, printed per call.
 *
 * `LOOPBACK_TRACE=1` on a dev server, and every endpoint a render reaches is
 * one line with its duration and the size of its answer. It is the only thing
 * that can say what a page's DATA costs as against its rendering, because these
 * calls never touch the network and so appear in no request log, no span and no
 * browser tab; a page timed from outside and compared against one of its
 * endpoints attributes the other six to rendering, which is exactly the mistake
 * the render budget made before this existed.
 *
 * Read inside the memoised body on purpose, so a line is a call that really
 * ran. Timed around the handler plus the drain of its body, since a handler
 * returns the moment its body is a stream and the work is in reading it.
 */
const TRACE = process.env.LOOPBACK_TRACE === "1";

type Snapshot = {
  readonly status: number;
  readonly headers: readonly (readonly [string, string])[];
  readonly body: ArrayBuffer;
};

/**
 * A page's own API calls, executed ONCE per render however many components ask
 * for them.
 *
 * **This is the memoisation the loopback took away, put back.** Next dedupes
 * identical `fetch` calls within one render pass, which is what lets
 * `generateMetadata` and the page body share a request; the whole point of this
 * module is that it never reaches `fetch`, so Next cannot see the call and that
 * guarantee quietly stopped applying. Measured on 2026-12-28 against a dev
 * server, both of the pages this site is built around ran their heaviest
 * endpoint TWICE for one render:
 *
 *   /eu/clans/FAME         overview 271ms + 314ms   (beside 6 section calls)
 *   /fr/eu/players/Straik   detail 1331ms + 1314ms  (beside battles)
 *
 * Both pages carry a comment stating the opposite, each written while the call
 * still went through `fetch`.
 *
 * `cache()` rather than a map of our own, because its scope is exactly the one
 * wanted and is the one Next documents for this: deduplicate matching calls
 * during ONE server request, persisting nothing across requests. A map keyed on
 * the URL would serve one reader's `/me` to the next.
 *
 * Every argument is a string on purpose. `cache()` compares arguments by
 * identity, so handing it the matched route (a fresh object out of
 * `matchRoute`) would make every call a miss and dedupe nothing at all. The
 * match is recomputed inside instead, which costs a walk of the route table and
 * is what makes the key comparable.
 */
const dispatchOnce = cache(
  async (href: string, headers: string): Promise<Snapshot | null> => {
    const url = new URL(href);
    const match = matchRoute(url.pathname);
    if (!match) return null;
    const mod = await match.load();
    const started = TRACE ? performance.now() : 0;
    const res = await mod.GET(
      new Request(url, { headers: JSON.parse(headers) as Record<string, string> }),
      { params: Promise.resolve(match.params) },
    );
    const snapshot: Snapshot = {
      status: res.status,
      headers: [...res.headers.entries()],
      body: await res.arrayBuffer(),
    };
    if (TRACE) {
      console.log(
        `[loopback] ${Math.round(performance.now() - started)}ms ${url.pathname}${url.search} (${Math.round(snapshot.body.byteLength / 1024)}kb)`,
      );
    }
    return snapshot;
  },
);

/**
 * The request headers that make two calls to one URL different answers, as a
 * stable string so `cache()` can compare them.
 *
 * It carries the WHOLE header set rather than an allowlist: the `/me` endpoints
 * answer from the session cookie, and an allowlist that forgot one would serve
 * a reader somebody else's data, which is the one mistake here that is worse
 * than a missed dedupe. Sorted, so two callers spelling the same headers in a
 * different order still share an entry.
 */
function headerKey(
  init: Parameters<typeof fetch>[1],
  input: Parameters<typeof fetch>[0],
): string {
  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined),
  );
  const pairs = [...headers.entries()].sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(Object.fromEntries(pairs));
}

/**
 * The endpoints whose body is a stream, which must never be buffered.
 *
 * Nothing renders these server-side (the SDK models them as subscriptions
 * rather than awaitable calls), so this is a guard rather than a path taken:
 * reading an SSE channel to its end never finishes, so one such call would hang
 * a render for good instead of merely being slow.
 */
function isStreaming(pathname: string): boolean {
  return pathname.endsWith("/sse") || pathname.endsWith("/ndjson");
}

// Dispatch a request to its in-process route handler, or return null when it
// can't be handled here (not a GET, or no route matches). GET-only: every
// awaitable SDK data method is a GET; mutations (POST/PUT/DELETE) and the SSE /
// NDJSON specials are never rendered server-side, so they belong on real fetch.
// The full URL (query string included) is handed to the handler, so endpoints
// reading `new URL(req.url).searchParams` see their params exactly as over HTTP.
async function dispatchInProcess(
  input: Parameters<typeof fetch>[0],
  init: Parameters<typeof fetch>[1],
): Promise<Response | null> {
  const method = (
    init?.method ?? (input instanceof Request ? input.method : "GET")
  ).toUpperCase();
  if (method !== "GET") return null;
  const url = new URL(
    typeof input === "string" || input instanceof URL ? input : input.url,
  );
  if (isStreaming(url.pathname)) {
    const match = matchRoute(url.pathname);
    if (!match) return null;
    const mod = await match.load();
    return mod.GET(new Request(url, init), {
      params: Promise.resolve(match.params),
    });
  }
  // Recorded as a span of whatever trace is open, which is how a PAGE learns
  // what it called. A handler reached through here opens a trace of its own
  // (`measured`), and that replaces the page's for the duration, so the
  // handler's spans land in the handler's line and the page would otherwise see
  // a total with nothing under it. Outside a trace `traced` is a no-op, so an
  // un-instrumented caller pays one branch.
  //
  // The raw path rather than the route pattern, because what a diagnosis needs
  // is which clan or which player was being assembled, and the pattern is
  // already the label of the handler's own line.
  const snapshot = await traced(`sdk ${url.pathname}`, () =>
    dispatchOnce(url.href, headerKey(init, input)),
  );
  if (!snapshot) return null;
  // A fresh Response per caller: a body can only be read once, so the shared
  // entry holds the bytes and each caller reads its own copy of them.
  return new Response(snapshot.body, {
    status: snapshot.status,
    headers: snapshot.headers as [string, string][],
  });
}

// Build: never touch the network. A request the registry can't place is a bug
// (or an endpoint added after the deployed API), surfaced as a throw for
// `buildSafe` to turn into an empty prerender.
const buildLoopbackFetch: typeof fetch = async (input, init) => {
  const res = await dispatchInProcess(input, init);
  if (res) return res;
  const pathname = new URL(
    typeof input === "string" || input instanceof URL ? input : input.url,
  ).pathname;
  throw new Error(`[sdk loopback] no local route handler for ${pathname}`);
};

// Runtime: in-process for matched GETs, real HTTP for everything else.
const runtimeLoopbackFetch: typeof fetch = async (input, init) =>
  (await dispatchInProcess(input, init)) ?? fetch(input, init);

// Server only (build and runtime). The browser never has this global, so client
// components fall back to plain same-origin fetch; the module itself is
// server-graph only, so the route-handler stack never enters a client bundle.
if (typeof window === "undefined") {
  (globalThis as { __unicumLoopbackFetch?: typeof fetch }).__unicumLoopbackFetch =
    process.env.NEXT_PHASE === "phase-production-build"
      ? buildLoopbackFetch
      : runtimeLoopbackFetch;
}
