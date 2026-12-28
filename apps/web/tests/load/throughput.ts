import assert from "node:assert/strict";
import test from "node:test";

import { describeBurst, runBurst } from "../utils/load";

/**
 * How many successful requests a second each endpoint must sustain.
 *
 * **This is the assertion the site did not have.** On 2026-12-28 production ran
 * at 2.2% CPU idle with roughly 155 requests in flight at all times, and every
 * endpoint's average sat between 1,291ms and 3,800ms while its best reading was
 * 1 to 24ms. Nothing was slow; everything was queueing. A latency test cannot
 * see that, because the request it times is the one with nothing in front of
 * it. Sustained throughput is what "instant" means in practice: a reader only
 * experiences a site as immediate while demand stays under capacity.
 *
 * **`demand` is what production asks of this endpoint**, measured over eight
 * minutes of real traffic on 2026-12-28. **`floor` is what this environment
 * must still manage**, and the two are deliberately different numbers: a dev
 * machine runs one worker against a database 32ms away, where production runs
 * five on the same host, so a floor set at `demand` would fail for reasons that
 * have nothing to do with the code. The floor exists to catch a REGRESSION,
 * which is the question worth asking on every change. The gap between the two
 * is printed on every run so nobody mistakes a passing floor for a met target.
 *
 * Raise a floor whenever a change earns it. Never lower one to make this pass.
 */
const ENDPOINTS = [
  {
    name: "player detail",
    path: "/api/eu/players/Straik",
    demand: 23,
    floor: 4,
    why: "The busiest endpoint on the site: 11,193 calls in eight minutes. Everything else is noise beside it.",
  },
  {
    name: "clan overview",
    path: "/api/eu/clans/FAME",
    demand: 6,
    floor: 3,
    why: "Second busiest, and the one behind the four clan tabs that each render in ~3s.",
  },
  {
    name: "player tanks",
    path: "/api/eu/players/Straik/tanks",
    demand: 5,
    floor: 3,
    why: "The garage table, read on its own tab and again by the profile.",
  },
  {
    name: "clan members",
    path: "/api/eu/clans/FAME/members",
    demand: 3,
    floor: 3,
    why: "Reads the roster, which is the slowest page on the site.",
  },
  {
    name: "recent player board",
    path: "/api/eu/players/top?period=30d&metric=wn8",
    demand: 2,
    floor: 3,
    why: "A materialized read, so it should outrun every per-entity endpoint above. If it does not, the table behind it has regrown.",
  },
] as const;

/** Requests in flight. Low on purpose: this measures a floor, not a ceiling. */
const CONNECTIONS = 4;
/** Long enough that one slow answer does not decide the figure. */
const DURATION_SECONDS = 10;

export async function throughputTests(baseUrl: string): Promise<void> {
  for (const e of ENDPOINTS) {
    await test(`Throughput: ${e.name} >= ${e.floor} ok/s`, async () => {
      const result = await runBurst(`${baseUrl}${e.path}`, {
        connections: CONNECTIONS,
        duration: DURATION_SECONDS,
      });
      console.log(describeBurst(e.name, result));
      console.log(
        `      production asks ${e.demand}/s; this run manages ${result.okPerSecond.toFixed(1)}/s`,
      );
      // A burst that answered nothing at all is a broken target rather than a
      // slow one, and saying so beats a throughput assertion nobody can read.
      assert.ok(
        result.ok > 0,
        `${e.name} answered no 2xx at all over ${DURATION_SECONDS}s: ${describeBurst(e.name, result).trim()}. Check the server is up and the subject exists on this database.`,
      );
      assert.ok(
        result.okPerSecond >= e.floor,
        `${e.name} sustained ${result.okPerSecond.toFixed(1)} ok/s, under its floor of ${e.floor}. ${e.why}`,
      );
    });
  }
}
