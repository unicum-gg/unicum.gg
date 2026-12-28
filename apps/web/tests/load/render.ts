import assert from "node:assert/strict";
import test, { before } from "node:test";

/**
 * What RENDERING a page costs, as against loading its data.
 *
 * **This is the measurement the project was missing, and it is the one that
 * matters.** Every figure gathered on 2026-12-28 pointed at the renderer and
 * nothing measured it: the profile's loaders issue one statement each and
 * compute in 45 to 124ms (see `tests/perf/critical-path`), production averages
 * 1,291 to 3,800ms per endpoint, and the clan tabs log 2.5 to 3.2 seconds with
 * an EMPTY span list, which means the time is going somewhere no instrumented
 * code can see. A data budget cannot find that, because the data was never the
 * expensive part.
 *
 * The method is the subtraction that works elsewhere in this suite: time the
 * page, time the API call it is built from, and what remains is the render plus
 * the framework around it. Measured that way on a dev server, 2026-12-28:
 *
 *   /eu/players/Straik     385ms page − 106ms api =  279ms render  (2.6x)
 *   /eu/clans/FAME       1,105ms page − 182ms api =  923ms render  (5.1x)
 *
 * **What this figure is and is not.** It is taken against `next dev`, which
 * compiles on demand and optimises nothing, so the absolute milliseconds are
 * inflated and are NOT production's. What survives that is the ratio and the
 * direction: a page spending five times its data budget inside React is the
 * same shape on any build, and a change that makes it ten will show here. The
 * standalone build would give truer numbers and cannot serve a page at all on
 * this machine (every path answers 308 on its own address, cause unestablished),
 * which is exactly why this had gone unmeasured.
 *
 * A ceiling is half again the measurement, for the reason the net timings give:
 * a duration keeps its swing where a statement count has none.
 */

const PAGES = [
  {
    name: "player profile",
    page: "/eu/players/Straik",
    api: "/api/eu/players/Straik",
    // 279ms measured. The page the whole site is built around.
    renderBudgetMs: 450,
  },
  {
    name: "clan overview",
    page: "/eu/clans/FAME",
    api: "/api/eu/clans/FAME",
    // 923ms measured, the worst of the two by far, and the page whose four
    // tabs each log 2.5 to 3.2 seconds in production with no spans at all.
    renderBudgetMs: 1400,
  },
] as const;

/** Milliseconds for one GET, with the body drained. */
async function time(url: string): Promise<number> {
  const start = performance.now();
  const res = await fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(180_000),
  });
  await res.arrayBuffer();
  if (res.status !== 200) {
    throw new Error(
      `${url} answered ${res.status}, so its timing means nothing`,
    );
  }
  return performance.now() - start;
}

/** The fastest of a few, which is the closest this gets to the code's cost. */
async function best(url: string, samples = 3): Promise<number> {
  let ms = Number.POSITIVE_INFINITY;
  for (let i = 0; i < samples; i += 1) ms = Math.min(ms, await time(url));
  return ms;
}

export function renderCostTests(baseUrl: string): void {
  before(async () => {
    // One throwaway hit per route first: `next dev` compiles on demand, and the
    // first request to a page measured 4,005ms against 385ms warm. Leaving that
    // in would have every budget below reading the compiler.
    for (const p of PAGES) {
      await time(`${baseUrl}${p.page}`).catch(() => 0);
      await time(`${baseUrl}${p.api}`).catch(() => 0);
    }
  });

  for (const p of PAGES) {
    test(`Render: ${p.name} under ${p.renderBudgetMs}ms of rendering`, async () => {
      const pageMs = await best(`${baseUrl}${p.page}`);
      const apiMs = await best(`${baseUrl}${p.api}`);
      const renderMs = Math.max(0, Math.round(pageMs - apiMs));
      const ratio = apiMs > 0 ? renderMs / apiMs : 0;
      console.log(
        `  ${p.name}: ${renderMs}ms render (${Math.round(pageMs)}ms page − ${Math.round(apiMs)}ms api), ${ratio.toFixed(1)}x its data`,
      );
      assert.ok(
        renderMs <= p.renderBudgetMs,
        `${p.name} spent ${renderMs}ms rendering, over its ceiling of ${p.renderBudgetMs}ms. That is time inside React and the framework, with its data loading already subtracted.`,
      );
    });
  }
}
