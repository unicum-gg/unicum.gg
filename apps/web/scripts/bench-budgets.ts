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
//
// Every entry is the FASTEST of the run's warm samples, and the whole table was
// re-recorded on that basis on 2026-12-27: an entry from before that is a
// median and the two are not comparable. The reason is in `Result.warmMs`, and
// it is that a median here carries the database's load at the instant it was
// taken rather than the code's cost. Two clean runs of the same build half an
// hour apart disagreed by up to 37% on their medians, and a table lowered from
// one of them failed 8 endpoints on the next, three of them by under 10ms.
//
// **A figure here is not what production pays**, and reading it as one sends
// the work to the wrong place. The bench runs from a developer's machine
// against the PRODUCTION database, 32ms of round trip away (measured
// 2026-12-27), so every statement an endpoint issues in series adds 32ms that
// production, on the same host as its database, does not pay. Nothing doing
// more than two sequential reads can ever show under the 100ms target here, and
// the endpoint this table used to rank first, `mark-holders` at 4,160ms,
// answered 6 requests in half an hour in production while the five endpoints of
// the player page answered 72% of them. So this table is a REGRESSION guard,
// whose value is that its conditions are the same from one run to the next, and
// never the measurement of whether the target is met: that one is read from
// `pg_stat_statements` and from the `{perf}` spans in the web container's log.
//
// It also carries that bench's own variance, which is the database's load at
// the time rather than the code's: a run taken while the same database was
// being profiled by hand read 17 endpoints over budget, and the clean run
// half an hour later read one. Re-measure before believing a rise, and
// re-measure a few times before lowering an entry.
export const BUDGETS: Record<string, number> = {
  "/{region}/players/onslaught": 1050,
  "/{region}/battles": 779,
  "/{region}/tanks/{slug}/mark-holders": 778,
  "/{region}/clans/{tag}/onslaught": 726,
  "/{region}/tanks/{slug}/loadouts": 674,
  "/{region}/clans/{tag}/tournaments": 660,
  "/{region}/clans/onslaught": 603,
  "/{region}/players/{nickname}": 519,
  "/{region}/players/{nickname}/tanks": 510,
  "/og/{region}/players/compare": 465,
  "/{region}/players/clanless": 464,
  "/{region}/maps/{slug}/statistics": 458,
  "/og/{region}/players/{nickname}": 443,
  "/{region}/clans/{tag}/vehicles": 440,
  "/{region}/players/compare": 404,
  "/{region}/players/onslaught/history": 385,
  "/{region}/clans/{tag}/members": 379,
  "/{region}/tanks/changes": 378,
  "/og/{region}/clans/compare": 367,
  "/{region}/players/{nickname}/sessions": 366,
  "/{region}/clans/{tag}/stronghold": 359,
  "/{region}/clans/compare": 357,
  "/{region}/tanks/{slug}/detail": 316,
  "/og/{region}/tanks/{slug}": 293,
  "/og/{region}/clans/{tag}": 290,
  "/{region}/clans/{tag}/activity": 288,
  "/{region}/clans/{tag}/clan-wars": 288,
  "/{region}/clans/{tag}/previous-clans": 288,
  "/{region}/players/{nickname}/tanks/{slug}": 281,
  "/{region}/players/rampage": 276,
  "/{region}/players/activity": 272,
  "/{region}/maps/changes": 266,
  "/{region}/clans/{tag}/maneuvers": 265,
  "/{region}/players/{nickname}/battles/economy": 248,
  "/{region}/players/{nickname}/battles": 246,
  "/{region}/players/{nickname}/tanks/{slug}/loadout": 243,
  "/og/{region}/maps/{slug}": 234,
  "/{region}/tanks/specifications": 234,
  "/{region}/clans/{tag}/videos": 233,
  "/{region}/clans/stronghold/top": 230,
  "/{region}/calendar": 219,
  "/{region}/tanks/{slug}/similar": 215,
  "/{region}/tanks": 214,
  "/{region}/tanks/{slug}": 214,
  "/{region}/tanks/{slug}/economics": 213,
  "/{region}/clans/finder": 211,
  "/{region}/videos": 209,
  "/{region}/tanks/economics": 207,
  "/{region}/tanks/marks-of-mastery": 207,
  "/{region}/tanks/spotlight": 204,
  "/{region}/tanks/marks-of-excellence": 203,
  "/{region}/tanks/{slug}/marks-of-mastery": 198,
  "/{region}/tanks/{slug}/mark-holders/me": 188,
  "/{region}/tanks/{slug}/specifications": 186,
  "/{region}/tanks/{slug}/marks-of-excellence": 182,
  "/{region}/clans/{tag}": 180,
  "/{region}/tanks/{slug}/top-players/me": 180,
  "/{region}/players/{nickname}/achievements": 177,
  "/{region}/tanks/{slug}/history": 174,
  "/{region}/players/{nickname}/skirmish": 171,
  "/{region}/players/{nickname}/onslaught": 166,
  "/{region}/players/{nickname}/maneuvers": 160,
  "/{region}/clans/languages": 159,
  "/{region}/players/{nickname}/battles/players": 159,
  "/{region}/players/top": 154,
  "/{region}/players/{nickname}/tournaments": 154,
  "/{region}/maps/{slug}/videos": 153,
  "/{region}/players/marks": 153,
  "/{region}/clans/top": 152,
  "/{region}/maps/{slug}/positions": 149,
  "/{region}/clans/{tag}/supporters": 147,
  "/{region}/coverage": 129,
  "/usage/mod": 129,
  "/{region}/players/winrate-by-tier": 128,
  "/{region}/players/distribution": 114,
  "/support/podium": 109,
};
// How much over its budget an endpoint may drift before the run fails, so normal
// jitter does not turn CI red. Ratio, not milliseconds: 20% of 40ms is noise,
// 20% of 2s is not.
export const BUDGET_SLACK = Number(process.env.BENCH_SLACK ?? 0.25);
