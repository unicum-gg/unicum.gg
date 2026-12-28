/**
 * The load suite: what the site can absorb, rather than what one idle call
 * costs. Run against a LOCAL server, never production.
 *
 *   TEST_BASE_URL=http://localhost:3620 pnpm --filter @unicum.gg/web test:load
 *
 * It is a suite of its own rather than a member of `pnpm test` because it needs
 * a running server, and this repository's rule is that a test which skips when
 * its dependency is absent is a test that never runs.
 */
import { throughputTests } from "./throughput";

const DEFAULT_BASE_URL = "http://localhost:3000";

/**
 * Pointing a burst at production would add load to the thing being diagnosed,
 * on a machine already measured at 2.2% CPU idle. It takes an explicit
 * `TEST_ALLOW_REMOTE=1` rather than being merely discouraged in a comment,
 * because the default here is one typo away from being the wrong answer.
 */
function assertLocal(baseUrl: string): void {
  const host = new URL(baseUrl).hostname;
  const local =
    host === "localhost" || host === "127.0.0.1" || host.endsWith(".local");
  if (!local && process.env.TEST_ALLOW_REMOTE !== "1") {
    throw new Error(
      `Refusing to run a load test against ${host}. This suite drives sustained concurrent traffic; against production it adds load to the very thing it is measuring. Point TEST_BASE_URL at a local server, or set TEST_ALLOW_REMOTE=1 if you really mean it.`,
    );
  }
}

/** Fail with something a reader can act on rather than a connection refused. */
async function assertReachable(baseUrl: string): Promise<void> {
  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      throw new Error(`/api/health answered ${res.status}`);
    }
    await res.arrayBuffer();
  } catch (err) {
    throw new Error(
      `No server at ${baseUrl}: ${err instanceof Error ? err.message : err}. Start one (a production build, not \`next dev\`, which measures the compiler rather than the code) and pass TEST_BASE_URL.`,
    );
  }
}

export async function loadTests(): Promise<void> {
  const baseUrl = (process.env.TEST_BASE_URL ?? DEFAULT_BASE_URL).replace(
    /\/$/,
    "",
  );
  assertLocal(baseUrl);
  await assertReachable(baseUrl);
  console.log(`\nLoad suite against ${baseUrl}\n`);
  await throughputTests(baseUrl);
}

loadTests().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
