/**
 * What each endpoint is allowed to cost, and the target it is being held to.
 *
 * Split out of `bench-endpoints.ts` because the table is data rather than
 * logic: it is edited whenever a change earns a lower number, and the bench
 * itself is not.
 *
 * **These numbers only mean anything at the bench's DEFAULT settings** (five
 * warm samples, 300ms of settling between them). Measured with
 * `BENCH_SAMPLES=1 BENCH_SETTLE_MS=0`, six of them read 20 to 60% over, which is
 * one reading of a figure that swings with GC and with the previous request's
 * fire-and-forget work, not a regression. A run that lowers either setting is
 * for a quick look, never for a verdict.
 */

// The budget every endpoint is held to, in warm wall-clock milliseconds, and the
// reason this script now exits non-zero.
//
// WHY a budget rather than a ranking. The ranking says which endpoint is
// slowest, which is the question to ask once; a budget says whether anything got
// worse, which is the question to ask on every change. Without one this file
// printed a table nobody diffed, and the site spent a month being "slow" with no
// number to point at.
//
// 100ms is the target, not the current state. `BUDGETS` below records what each
// endpoint measures TODAY so a regression fails immediately while the gap to the
// target is closed deliberately: an entry is a debt with its amount written
// down, never a permission. Lower one whenever a change earns it, and never
// raise one to make the bench pass.
export const TARGET_MS = Number(process.env.BENCH_TARGET_MS ?? 100);
// Measured against a local production build, warm, with the per-entity payload
// caches bypassed (PERF_BYPASS_PAYLOAD_CACHE=1), which is the cache-miss cost a
// reader pays on a profile nobody has opened in the last hour.
export const BUDGETS: Record<string, number> = {
  "/{region}/tanks/{slug}/mark-holders": 4160,
  "/{region}/players/onslaught": 1195,
  "/{region}/battles": 828,
  "/{region}/clans/{tag}/onslaught": 713,
  "/{region}/tanks/{slug}/loadouts": 649,
  "/{region}/clans/{tag}/tournaments": 643,
  "/{region}/players/{nickname}": 616,
  "/{region}/clans/onslaught": 594,
  "/{region}/players/{nickname}/battles/economy": 516,
  "/{region}/players/{nickname}/tanks": 512,
  "/{region}/maps/{slug}/statistics": 509,
  "/{region}/players/{nickname}/battles": 493,
  "/og/{region}/players/compare": 473,
  "/{region}/players/clanless": 473,
  "/og/{region}/players/{nickname}": 466,
  "/{region}/clans/compare": 458,
  "/{region}/players/compare": 406,
  "/og/{region}/clans/compare": 393,
  "/{region}/players/rampage": 383,
  "/{region}/players/{nickname}/battles/players": 381,
  "/{region}/clans/{tag}/vehicles": 380,
  "/{region}/clans/{tag}/members": 377,
  "/{region}/clans/{tag}/stronghold": 364,
  "/{region}/players/{nickname}/sessions": 350,
  "/og/{region}/clans/{tag}": 346,
  "/{region}/players/onslaught/history": 346,
  "/{region}/tanks/changes": 318,
  "/{region}/clans/{tag}/clan-wars": 302,
  "/{region}/tanks/{slug}/detail": 291,
  "/{region}/clans/{tag}/activity": 290,
  "/{region}/clans/{tag}/previous-clans": 290,
  "/og/{region}/tanks/{slug}": 290,
  "/{region}/clans/finder": 286,
  "/{region}/players/activity": 283,
  "/{region}/maps/changes": 270,
  "/{region}/players/{nickname}/tanks/{slug}": 257,
  "/{region}/calendar": 246,
  "/og/{region}/maps/{slug}": 233,
  "/{region}/tanks/specifications": 232,
  "/{region}/tanks/{slug}/similar": 231,
  "/{region}/clans/{tag}/maneuvers": 229,
  "/{region}/players/{nickname}/tanks/{slug}/loadout": 218,
  "/{region}/clans/stronghold/top": 217,
  "/{region}/clans/{tag}/videos": 216,
  "/{region}/tanks": 209,
  "/{region}/clans/{tag}": 206,
  "/{region}/tanks/economics": 201,
  "/{region}/videos": 199,
  "/{region}/tanks/{slug}/top-players/me": 199,
  "/{region}/tanks/marks-of-mastery": 198,
  "/{region}/tanks/marks-of-excellence": 197,
  "/{region}/tanks/{slug}/economics": 197,
  "/{region}/tanks/{slug}/mark-holders/me": 197,
  "/{region}/tanks/{slug}": 196,
  "/{region}/tanks/{slug}/marks-of-mastery": 196,
  "/{region}/tanks/{slug}/marks-of-excellence": 195,
  "/{region}/tanks/{slug}/specifications": 192,
  "/{region}/tanks/spotlight": 190,
  "/{region}/players/{nickname}/achievements": 170,
  "/{region}/players/marks": 169,
  "/{region}/players/{nickname}/onslaught": 166,
  "/{region}/maps/{slug}/positions": 162,
  "/{region}/players/{nickname}/maneuvers": 162,
  "/{region}/players/{nickname}/skirmish": 162,
  "/{region}/clans/top": 157,
  "/{region}/clans/{tag}/supporters": 154,
  "/{region}/players/{nickname}/tournaments": 153,
  "/{region}/players/top": 152,
  "/{region}/tanks/{slug}/history": 151,
  "/{region}/maps/{slug}/videos": 148,
  "/{region}/clans/languages": 144,
  "/{region}/players/winrate-by-tier": 127,
  "/{region}/tournaments": 123,
  "/{region}/coverage": 122,
  "/usage/mod": 122,
  "/{region}/players/distribution": 117,
  "/{region}/maneuvers": 110,
};
// How much over its budget an endpoint may drift before the run fails, so normal
// jitter does not turn CI red. Ratio, not milliseconds: 20% of 40ms is noise,
// 20% of 2s is not.
export const BUDGET_SLACK = Number(process.env.BENCH_SLACK ?? 0.25);
