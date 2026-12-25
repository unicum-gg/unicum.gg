import path from "node:path";
import type { NextConfig } from "next";

import "./env";
import { buildId } from "./config/build-id";
import { experimental } from "./config/experimental";
import { headers } from "./config/headers";
import { images } from "./config/images";
import { redirects } from "./config/redirects";

const nextConfig: NextConfig = {
  // ISR / server cache handler. The default handler writes every generated page
  // to the container's local disk with no eviction, so the `force-static` player
  // and clan pages (on-demand over ~2M+ entities) grow it without bound and fill
  // the disk. Per the Next.js self-hosting guide, we swap in a Redis-backed
  // handler with a TTL eviction policy (see `config/cache-handler.js`) and
  // disable the in-memory LRU so every instance reads the same shared, bounded
  // cache.
  cacheHandler: require.resolve("./config/cache-handler.js"),
  cacheMaxMemorySize: 0,
  // Next gzips every response through the bundled `compression` middleware,
  // which calls `zlib.createGzip()` per response. A live Gzip instance costs
  // 183 KiB of RSS once it has compressed anything, and declares only 16 KiB of
  // it to V8 (measured 2026-12-25, 1000 instances, locally): a factor of 11. V8
  // sizes collection pressure on the heap and the external figure it is told
  // about, so it sees a few hundred bytes per instance and has no reason to
  // collect them. Measured on a production worker the same day: 1,007 live Gzip
  // instances holding ~184 MiB, while 2,700 of the 2,966 live streams were
  // already destroyed.
  //
  // Next knows: `server/lib/release-compression-stream.js` exists in 16.4.6 and
  // says "the middleware never ends its zlib stream, which then leaks past GC".
  // Its repair only covers a client disconnect, returning early on
  // `res.writableFinished`, so a response that completed normally still waits
  // for a GC that the under-reporting above is what delays.
  //
  // That is what broke the memory budget. `ecosystem.config.cjs` derives the V8
  // heap ceiling by subtracting a NON_HEAP_MB of 1150 from each worker's slice,
  // and the non-heap it was measured against on 2026-11-30 was 520 to 720 MiB.
  // It read 1,178 MiB on 2026-12-25, so the budget's margin went from +430 MiB
  // to -28 and every worker converged on PM2's 2,380 MiB kill threshold: 11
  // restarts in 6 hours, with the heap capped at 1,230 MiB running at 82% and
  // spending 16% of wall clock in GC (mark-compacts averaging 354 ms).
  //
  // Turning it off is free for the reader because Cloudflare sits in front and
  // compresses for the client either way. What it costs is bandwidth on the
  // origin-to-Cloudflare hop, where an entity page is ~405 KB rather than ~50.
  //
  // One thing to know before reverting: the middleware is also what puts
  // `Accept-Encoding` in the response `Vary`, and the Cloudflare cache rule for
  // entity pages bypasses the cache when any header named there has no explicit
  // per-header configuration. Removing it from `Vary` leaves the four RSC
  // headers, which do have one. Putting it back needs the `accept-encoding`
  // entry on that rule to still exist.
  compress: false,
  // Self-contained server bundle so we can run N worker processes across all
  // cores (PM2 cluster) instead of one `next start` pinned to a single core.
  // `outputFileTracingRoot` points at the pnpm workspace root so the traced
  // bundle includes the transpiled `@unicum.gg/*` packages and hoisted deps.
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  // `tiktoken` is the WASM token counter behind the Markdown twin's
  // `x-markdown-tokens` header. It has to stay OUT of the bundle: its loader
  // reaches its 5.6 MB `tiktoken_bg.wasm` with an `fs.readFileSync` on a path
  // it computes at runtime by walking up from `__dirname`, which no bundler
  // can rewrite and which file tracing cannot follow either, reading static
  // requires only.
  //
  // Being external is only half of it, and the other half is NOT here: the
  // traced files land under `node_modules/.pnpm/...` with nothing linking them
  // from `apps/web/node_modules`, so `scripts/copy-standalone-assets.ts` is
  // what makes the package resolvable in the output. Keep the two lists equal.
  serverExternalPackages: ["tiktoken"],
  // Allow a separate build output dir (e.g. running a prod `next start` on one
  // port while `next dev` uses the default `.next` on another). Defaults to
  // `.next`; override with NEXT_DIST_DIR for a side-by-side prod instance.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Workspace packages ship TypeScript source; Next transpiles them.
  transpilePackages: [
    "@unicum.gg/core",
    "@unicum.gg/shared",
    "@unicum.gg/sdk",
    "@unicum.gg/wargaming",
  ],
  // Local auth testing runs on `http://127.0.0.1:3000` because WG OpenID
  // rejects a `localhost` redirect_uri but accepts the loopback IP. The dev
  // server is initialised on `localhost`, so without this Next blocks the
  // cross-origin dev requests from 127.0.0.1 (HMR + client fetches never fire
  // and interactive widgets stay frozen on their SSR placeholder). Dev-only.
  allowedDevOrigins: ["127.0.0.1"],
  // Next streams metadata (`<title>`, canonical, og:*) into the body as React-19
  // hoistable elements and hoists them to `<head>` client-side, so a crawler
  // that doesn't run JS sees an empty `<head>`. `/.*/` is Next's documented way
  // to fully disable streaming metadata, so every request renders it blocking in
  // the `<head>`. ISR/prerendered pages (tanks, clans, home) already resolve
  // metadata at build and never streamed, so this only affects the pages still
  // rendered dynamically (player). The cost is minimal: generateMetadata shares
  // the page's memoized fetch, so the head flushes with it instead of before it.
  // https://nextjs.org/docs/app/api-reference/config/next-config-js/htmlLimitedBots#disabling
  htmlLimitedBots: /.*/,
  ...buildId,
  // The leaderboard pages prerender 3 metric variants per language at
  // build, each kicking off a ~2-5s heavy CTE chain on the EU dataset.
  // The 60s default trips on the largest languages (`ru`, `de`, `pl`)
  // when other workers are competing on the same Postgres pool.
  staticPageGenerationTimeout: 300,
  experimental,
  images,
  redirects,
  headers,
};

export default nextConfig;
