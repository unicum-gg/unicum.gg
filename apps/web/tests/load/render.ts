import assert from "node:assert/strict";
import test, { before } from "node:test";

/**
 * What RENDERING a page costs, as against loading the data it is built from.
 *
 * **This is the measurement the project was missing, and the first version of
 * it got the arithmetic wrong in a way worth recording.** It timed the page,
 * subtracted ONE endpoint, and called the remainder rendering. A page does not
 * make one call: the clan profile makes seven and the player profile two, all
 * started together, so six of the clan page's calls were being counted as
 * render time. That is how "a page costs five to seven times its own data"
 * reached `AGENTS.md`, and it was an artefact of subtracting a single call.
 *
 * The honest subtraction is the SLOWEST of the calls a page makes in parallel,
 * because that is what the page actually waits for: every loader here runs
 * inside one `Promise.all`, so the data costs `max(calls)` rather than their sum
 * and rather than any one of them. What remains is the render plus the framework
 * around it.
 *
 * **Why the list of endpoints is written out below rather than discovered.**
 * These calls never touch the network: `services/sdk/loopback` dispatches them
 * straight to the in-process route handler, so nothing outside the process can
 * see them, which is exactly why they went uncounted. `LOOPBACK_TRACE=1` on the
 * dev server prints one line per call and is how this list is kept honest when
 * a page gains a loader.
 *
 * **What the figure is and is not.** It is taken against `next dev`, which
 * compiles on demand and optimises nothing, so the absolute milliseconds are
 * inflated and are NOT production's. What survives is the ratio and the
 * direction: a page spending more inside React than on all of its data is the
 * same shape on any build, and a change that doubles it shows here.
 *
 * The standalone build is truer and CAN be measured against: the 308 that kept
 * it out of reach was a launch mistake, not a bug (see AGENTS.md, "The
 * standalone build DOES serve pages"). Point `TEST_BASE_URL` at one to read
 * production-shaped figures; the budgets below are the dev server's and would
 * all pass with room to spare.
 */

const PAGES = [
  {
    name: "player profile",
    page: "/eu/players/Straik",
    /**
     * `detail` and `battles`, started together (the battles promise is created
     * before `loadDetail` is awaited, deliberately, so the two overlap).
     */
    api: ["/api/eu/players/Straik", "/api/eu/players/Straik/battles"],
    /**
     * 14 to 133ms measured over paired rounds, against 338 to 350ms for its
     * data, so **this page's render is smaller than the noise on its own
     * endpoints** and the subtraction cannot resolve it any finer. That is the
     * result rather than a shortcoming: the profile spends almost nothing inside
     * React next to what it spends loading. The ceiling is set at the worst
     * paired reading and guards the only thing still worth guarding here, a
     * render that becomes expensive enough to clear that noise.
     */
    renderBudgetMs: 250,
  },
  {
    name: "clan overview",
    page: "/eu/clans/FAME",
    /**
     * The overview, then the six section calls of one `Promise.all`. `vehicles`,
     * `tournaments`, `maneuvers` and `onslaught` are not here: the default view
     * resolves them to null without a call.
     */
    api: [
      "/api/eu/clans/FAME",
      "/api/eu/clans/FAME/members",
      "/api/eu/clans/FAME/previous-clans",
      "/api/eu/clans/FAME/activity",
      "/api/eu/clans/FAME/stronghold",
      "/api/eu/clans/FAME/clan-wars",
      "/api/eu/clans/FAME/videos",
    ],
    // 631 to 688ms measured, 1.6 to 1.8x its own data: the worse of the two
    // by far, and the one page here whose render is large enough to measure
    // repeatably (two consecutive runs read 631ms and 634ms).
    renderBudgetMs: 900,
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

/**
 * What the page waits for to get its data: the slowest of the calls it makes.
 *
 * Measured one at a time rather than concurrently, because what is wanted is
 * each endpoint's own cost: fired together against a single-process dev server
 * they queue behind each other on one event loop, and the slowest would then be
 * reading the queue rather than the work.
 */
async function dataCost(
  baseUrl: string,
  paths: readonly string[],
): Promise<{ ms: number; slowest: string }> {
  let ms = 0;
  let slowest = paths[0] ?? "";
  for (const path of paths) {
    const each = await time(`${baseUrl}${path}`);
    if (each > ms) {
      ms = each;
      slowest = path;
    }
  }
  return { ms, slowest };
}

type Reading = {
  readonly renderMs: number;
  readonly pageMs: number;
  readonly dataMs: number;
  readonly slowest: string;
};

/**
 * The cheapest render of a few, each timed as a PAIR.
 *
 * Not a detail, and the first version got it wrong: it took the best page time
 * and the best data time independently and subtracted one from the other. Those
 * two minima are reached at different moments under different load, so their
 * difference is not the cheapest render, it is not any render, and it swung from
 * 159ms to 253ms between two runs of an unchanged build. A ceiling cannot be set
 * on a figure like that: it either sits above every reading and guards nothing,
 * or it fails on a build that did not change.
 *
 * Pairing fixes it. Each round times the page and then its endpoints back to
 * back, so both halves meet the same machine, and the round with the cheapest
 * REMAINDER is the answer. One sample per half per round rather than a best-of,
 * since the rounds themselves are the repetition.
 */
async function bestRender(
  baseUrl: string,
  page: string,
  api: readonly string[],
  rounds = 3,
): Promise<Reading> {
  let best: Reading | null = null;
  for (let i = 0; i < rounds; i += 1) {
    const pageMs = await time(`${baseUrl}${page}`);
    const data = await dataCost(baseUrl, api);
    const renderMs = Math.max(0, pageMs - data.ms);
    if (!best || renderMs < best.renderMs) {
      best = { renderMs, pageMs, dataMs: data.ms, slowest: data.slowest };
    }
  }
  return best!;
}

export function renderCostTests(baseUrl: string): void {
  before(async () => {
    // One throwaway hit per route first: `next dev` compiles on demand, and the
    // first request to a page measured 4,005ms against 385ms warm. Leaving that
    // in would have every budget below reading the compiler.
    for (const p of PAGES) {
      await time(`${baseUrl}${p.page}`).catch(() => 0);
      for (const api of p.api) await time(`${baseUrl}${api}`).catch(() => 0);
    }
  });

  for (const p of PAGES) {
    test(`Render: ${p.name} under ${p.renderBudgetMs}ms of rendering`, async () => {
      const reading = await bestRender(baseUrl, p.page, p.api);
      const renderMs = Math.round(reading.renderMs);
      const ratio = reading.dataMs > 0 ? renderMs / reading.dataMs : 0;
      console.log(
        `  ${p.name}: ${renderMs}ms render (${Math.round(reading.pageMs)}ms page − ${Math.round(reading.dataMs)}ms for its slowest of ${p.api.length} calls, ${reading.slowest}), ${ratio.toFixed(1)}x its data`,
      );
      assert.ok(
        renderMs <= p.renderBudgetMs,
        `${p.name} spent ${renderMs}ms rendering, over its ceiling of ${p.renderBudgetMs}ms. That is time inside React and the framework, with the slowest of its ${p.api.length} data calls already subtracted.`,
      );
    });
  }
}
