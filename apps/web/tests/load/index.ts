/**
 * The suites that need a running server: what rendering a page costs on top of
 * loading its data, and what the site can absorb under concurrency. Run against
 * a LOCAL server, never production.
 *
 *   TEST_BASE_URL=http://localhost:3620 pnpm --filter @unicum.gg/web test:load
 *
 * Their own suite rather than members of `pnpm test` because they need a
 * server, and this repository's rule is that a test which skips when its
 * dependency is absent is a test that never runs.
 */
import { before } from "node:test";

import { renderCostTests } from "./render";
import { throughputTests } from "./throughput";

const DEFAULT_BASE_URL = "http://localhost:3000";

const baseUrl = (process.env.TEST_BASE_URL ?? DEFAULT_BASE_URL).replace(
  /\/$/,
  "",
);

/**
 * Pointing a burst at production would add load to the thing being diagnosed,
 * on a machine already measured at 2.2% CPU idle. It takes an explicit
 * `TEST_ALLOW_REMOTE=1` rather than being merely discouraged in a comment,
 * because the default here is one typo away from being the wrong answer.
 */
function assertLocal(url: string): void {
  const host = new URL(url).hostname;
  const local =
    host === "localhost" || host === "127.0.0.1" || host.endsWith(".local");
  if (!local && process.env.TEST_ALLOW_REMOTE !== "1") {
    throw new Error(
      `Refusing to run against ${host}. These suites drive sustained concurrent traffic; against production they add load to the very thing being measured. Point TEST_BASE_URL at a local server, or set TEST_ALLOW_REMOTE=1 if you really mean it.`,
    );
  }
}

/**
 * The checks run in `before` and the cases are registered SYNCHRONOUSLY below.
 *
 * Not a detail: `node --test` waits for a file to declare its tests, so an
 * `await` before the first `test()` leaves the runner with nothing registered
 * and it hangs rather than failing. The first version of the perf suite sat for
 * over 400 seconds printing nothing at all, and this file was written the same
 * way before it was caught.
 */
before(async () => {
  assertLocal(baseUrl);
  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`/api/health answered ${res.status}`);
    await res.arrayBuffer();
  } catch (err) {
    throw new Error(
      `No server at ${baseUrl}: ${err instanceof Error ? err.message : err}. Start one and pass TEST_BASE_URL. \`next dev\` works and is what the render budgets were recorded against, inflated figures and all; the standalone build would be truer and cannot serve a page on this machine.`,
    );
  }
  console.log(`\nServer suites against ${baseUrl}\n`);
});

// Render cost first: it is the cheap measurement and the one that has actually
// located this project's slowness, so a run cut short still answers the
// question worth asking.
renderCostTests(baseUrl);
void throughputTests(baseUrl);
