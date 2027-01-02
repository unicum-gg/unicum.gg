import assert from "node:assert/strict";
import test, { before } from "node:test";

import {
  countPlayerBattles,
  recentBattlesOf,
} from "@unicum.gg/core/battles/read";
import { getClanByTagCached } from "@unicum.gg/core/clans/repository";
import { getClanMembersCached } from "@unicum.gg/core/clans/repository/members";
import { tallyQueries } from "@unicum.gg/core/db/query-tally";
import { loadPlayerInitialData } from "@unicum.gg/core/players/initial-data";
import { getRatingHistory } from "@unicum.gg/core/players/rating-history";
import {
  readAccountRatings,
  readTankSnapshots,
} from "@unicum.gg/core/players/rating-history-reads";
import { loadPlayerGarage } from "@unicum.gg/core/players/garage";
import { countPlayerManeuversEditions } from "@unicum.gg/core/maneuvers/count";
import { isBattlesHidden } from "@unicum.gg/core/battles/privacy";
import {
  countEarnedAchievements,
  getAchievements,
} from "@unicum.gg/core/players/achievements";
import { getPlayerNameHistory } from "@unicum.gg/core/players/name-history";
import { countPlayerTournaments } from "@unicum.gg/core/tournaments/read";
import {
  getAccountTwitchLogin,
  isAccountBooster,
} from "@unicum.gg/core/players/badges";
import { loadPlayerTanks } from "@unicum.gg/core/players/tanks-list";
import { TankBattleMode } from "@unicum.gg/shared";
import { Region } from "@unicum.gg/wargaming";

import {
  describeNet,
  measureLatency,
  net,
  type Latency,
} from "../utils/latency";
import { LATENCY } from "../utils/measure";

/**
 * What each loader on the critical path costs: how many statements it issues,
 * and how long it takes once the round trips are taken out of that time.
 *
 * **This is the half a duration cannot measure.** A statement count does not
 * move with the machine, the network, the cache or the database's load: the
 * same code issues the same statements, so one more is a change to the code and
 * there is nothing to absorb. That is why there is no slack here where the
 * wall-clock bench needs its own, and why this means the same thing on any
 * machine.
 *
 * It is also the number that explains a slow endpoint. A read issued once per
 * row instead of once for the set pays its round trip every time, which is
 * invisible to a warm local timing (the rows are cached and it still returns
 * fast enough to pass) and is the difference between 100ms and a second on a
 * saturated host.
 *
 * **The duration is measured NET of the network**, which is what lets it be
 * asserted at all. The connection is probed at the start of the run and the
 * median round trip is multiplied by the statements the tally counted, so a
 * machine 32ms from the database and one on the same host report the same
 * figure for the same code. Without that subtraction a timing here is mostly a
 * reading of where the test is sitting: `scripts/bench-budgets.ts` says as
 * much, and it is why nothing doing more than two sequential reads can show
 * under the 100ms target in that bench.
 *
 * Each ceiling is a debt with its amount written down, never a permission.
 * Lower one whenever a change earns it. Raising one is allowed exactly when the
 * extra cost buys something the commit explains.
 */

/**
 * What each path may cost in NET milliseconds, with what it measured beside it.
 *
 * Half again the measurement rather than the measurement itself, which is the
 * one place a ceiling here is deliberately loose: subtracting the round trips
 * removes the geography but not the garbage collector or whatever else the
 * machine is doing, so a net duration still has a few percent of swing where a
 * statement count has none. The figure to read is the measurement in the
 * comment; the ceiling is only there to catch a change that doubles it.
 *
 * Measured 2026-12-28 from a developer's machine, 35.8ms from the database.
 * `LATENCY.INSTANT` is the project's target and two of the three already clear
 * it, which is the thing this table is here to keep true.
 */
const NET_BUDGET_MS = {
  // 79ms, under the 100ms target. One query with its CTEs since `1d7a6e4db`.
  player: 120,
  // 260ms, the only one of the three over the target, and therefore the only
  // algorithmic debt the critical path currently carries.
  battles: 400,
  // 91ms, under the target, reading a stored roster.
  members: 140,
  // The heaviest endpoint the site renders: 43.4% of all page-render CPU on
  // 2026-12-31, through the vehicle page, which draws this table beside the
  // open vehicle's record. 228ms at the median in production that day, of which
  // 98ms was the initial read.
  garage: 400,
  // The profile's progression curve, and the dearest read of its loader: 28.6ms
  // of CPU measured in isolation on 2027-01-02, against 13.3ms for the initial
  // data and 8.0ms for the garage. Every one of the profile's seven sections
  // pays it, the detail endpoint being called once per render whichever section
  // is open (210 calls for 210 renders, measured the same day). 242 and 264ms
  // net here, the dearest of the five cases and the one furthest from the
  // target.
  ratingHistory: 280,
} as const;

/** Who the cases are measured on: an account and a clan this database holds. */
const PLAYER = process.env.TEST_PLAYER ?? "Straik";
const CLAN = process.env.TEST_CLAN ?? "FAME";
const REGION = (process.env.TEST_REGION ?? "eu") as Region;

/**
 * Registers the cases SYNCHRONOUSLY and resolves the subject in `before`.
 *
 * Not a detail: `node --test` waits for a file to declare its tests, so an
 * `await` before the first `test()` leaves the runner with nothing registered
 * and it hangs rather than failing. Measured here: the first version of this
 * file sat for over 400 seconds printing nothing at all.
 */
export function criticalPathTests(): void {
  let accountId: number | null = null;
  let playerId: number | null = null;
  let clanId: number | null = null;
  let latency: Latency | null = null;

  before(async () => {
    // Probed once per run, before anything else: every net figure below is
    // this number times the statements that case issued.
    latency = await measureLatency();
    console.log(
      `  round trip to the database: ${latency.medianMs.toFixed(1)}ms median of ${latency.samplesMs.length}`,
    );

    // Resolved outside every tally: finding the account is the profile's own
    // first read and is counted in its case below, so paying for it again here
    // would double-count it everywhere.
    const initial = await loadPlayerInitialData(REGION, { nickname: PLAYER });
    accountId = initial.player?.accountId ?? null;
    playerId = initial.player?.id ?? null;
    assert.ok(
      accountId,
      `TEST_PLAYER=${PLAYER} is not tracked on ${REGION}, so every figure below would measure an early return rather than a read. Pick an account this database holds.`,
    );
    // The roster is read by id, not by tag, so the lookup belongs here for the
    // same reason the account's does: it is the page's own first read and
    // counting it again would charge it to the roster.
    const clan = await getClanByTagCached(REGION, CLAN);
    clanId = clan?.info.id ?? null;
    assert.ok(
      clanId,
      `TEST_CLAN=${CLAN} is not held on ${REGION}. Pick a clan this database knows.`,
    );
  });

  test("Statements: player initial data is ONE query", async () => {
    const start = performance.now();
    const { tally } = await tallyQueries(() =>
      loadPlayerInitialData(REGION, { nickname: PLAYER }),
    );
    const timing = net(
      performance.now() - start,
      tally.statements.length,
      latency as Latency,
    );
    console.log(describeNet("player initial data", timing));
    // One, because `1d7a6e4db` folded the whole profile into a single query
    // with its CTEs. It was several reads in series before, each paying its own
    // round trip, and that is the property this guards: a second statement here
    // means the fold came undone.
    assert.equal(
      tally.statements.length,
      1,
      `the profile's initial read issued ${tally.statements.length} statements instead of one. Each extra one is a round trip on the busiest endpoint of the site.`,
    );
    assert.ok(
      timing.netMs <= NET_BUDGET_MS.player,
      `player initial data cost ${timing.netMs}ms net, over its ceiling of ${NET_BUDGET_MS.player}ms. That is time spent computing, with the ${timing.statements} round trip(s) already subtracted, so it is the code rather than the distance to the database.`,
    );
    if (timing.netMs > LATENCY.INSTANT) {
      console.log(
        `      ${timing.netMs - LATENCY.INSTANT}ms over the ${LATENCY.INSTANT}ms target`,
      );
    }
  });

  test("Statements: the rating history is two reads, not one per vehicle", async () => {
    assert.ok(playerId, "subject not resolved");
    // Warmed first, like the garage below: this loader reads the encyclopedia
    // and both sets of expected values through caches a running server already
    // holds, and counting their first fill would measure the process's age.
    await getRatingHistory(REGION, playerId as number);
    const start = performance.now();
    const { tally } = await tallyQueries(() =>
      getRatingHistory(REGION, playerId as number),
    );
    const timing = net(
      performance.now() - start,
      tally.statements.length,
      latency as Latency,
    );
    console.log(describeNet("rating history", timing));
    // Two: the snapshots and the account ratings, read in parallel, whatever
    // the size of the garage or the length of the history.
    //
    // The snapshot read is deliberately UNBOUNDED, which looks like a defect
    // and was measured as the opposite. It returns the player's whole archive
    // where the rebuild only uses the last 90 days: 394 rows at the median
    // against 146 usable over twelve accounts on 2027-01-02, a factor of 4.9 and
    // up to 13.7 on an old account. Bounding it to the window plus each
    // vehicle's last row before it DOES pay on a middling account (35.9ms of
    // CPU against 31.1 over three alternated pairs, three of three) and costs
    // more on a large one, which is the account that matters: on this suite's
    // own subject it went 242 and 264ms net unbounded against 312 and 289
    // bounded, two pairs of two against. A `distinct on` adds a row per vehicle
    // and makes the planner work per partition, where reading the partition
    // whole is one walk of the primary key. Do not "fix" this without
    // alternating the pairs on a large garage.
    assert.equal(
      tally.statements.length,
      2,
      `the rating history issued ${tally.statements.length} statements instead of two. A third is a read per vehicle or per day, on a loader every section of the profile pays for.`,
    );
    // The two reads are PREPARED (one statement per region, built on first use:
    // see `db/prepared`), and that has to stay invisible here. A prepared
    // statement answers the same rows as the query it was built from, which was
    // checked row for row over six accounts from 7 to 1,675 rows on 2027-01-02,
    // and it saves 1.99ms per loader call, 17.4% over six alternated pairs, five
    // favourable. What the count below guards is that preparing did not split
    // either read in two: a placeholder fills a value and cannot add a clause, so
    // narrowing to one vehicle is its own statement rather than an extra one.
    const both = await tallyQueries(async () => {
      await readTankSnapshots(REGION, playerId as number);
      await readAccountRatings(REGION, playerId as number);
    });
    assert.equal(
      both.tally.statements.length,
      2,
      `the two prepared reads issued ${both.tally.statements.length} statements instead of two.`,
    );
    assert.ok(
      timing.netMs <= NET_BUDGET_MS.ratingHistory,
      `the rating history cost ${timing.netMs}ms net, over its ceiling of ${NET_BUDGET_MS.ratingHistory}ms. That is time spent computing, with the ${timing.statements} round trip(s) already subtracted, so it is the code rather than the distance to the database.`,
    );
    if (timing.netMs > LATENCY.INSTANT) {
      console.log(
        `      ${timing.netMs - LATENCY.INSTANT}ms over the ${LATENCY.INSTANT}ms target`,
      );
    }
  });

  test("Statements: the profile's small reads are ONE query each", async () => {
    assert.ok(accountId, "subject not resolved");
    // The small reads a profile render issues, each a single lookup and each now
    // a PREPARED statement (see `db/prepared`): the stored garage, the Maneuvers
    // edition count and the tournament count that decide whether those tabs
    // exist, the battle-list privacy flag, the medal count the tab label shows,
    // the linked Twitch channel, and the booster crest. Preparing them changes what they
    // cost, never what they answer, which was checked against the inline
    // queries they replace over five accounts on 2027-01-02.
    //
    // One each is the whole assertion. A second would mean a read per vehicle
    // on the garage, or the privacy flag asked once per battle rather than once
    // per list.
    const reads: ReadonlyArray<readonly [string, () => Promise<unknown>]> = [
      ["garage", () => loadPlayerGarage(REGION, accountId as number)],
      [
        "maneuvers editions",
        () => countPlayerManeuversEditions(REGION, accountId as number),
      ],
      ["battles privacy", () => isBattlesHidden(`${REGION}-${accountId as number}`)],
      [
        "earned medals",
        () => countEarnedAchievements(REGION, playerId as number),
      ],
      [
        "tournaments entered",
        () => countPlayerTournaments(REGION, accountId as number),
      ],
      ["twitch login", () => getAccountTwitchLogin(REGION, accountId as number)],
      // Three tables joined, and still one statement: that is the assertion.
      // Split in two it would be a second round trip on a crest almost nobody
      // carries, paid by every profile render.
      ["booster crest", () => isAccountBooster(REGION, accountId as number)],
      ["former nicknames", () => getPlayerNameHistory(REGION, accountId as number)],
      ["medal cabinet", () => getAchievements(REGION, playerId as number)],
      // The UNFILTERED count, which is the one the tab label reads. The filtered
      // form changes the clause's shape rather than a value in it, so it is not
      // prepared and is not what this asserts.
      ["battle count", () => countPlayerBattles(REGION, accountId as number)],
    ];
    for (const [name, read] of reads) {
      await read(); // warm: the first call of a prepared statement builds it
      const { tally } = await tallyQueries(read);
      assert.equal(
        tally.statements.length,
        1,
        `${name} issued ${tally.statements.length} statements instead of one.`,
      );
    }
  });

  test("Statements: the garage reads for the set, not per vehicle", async () => {
    assert.ok(accountId, "subject not resolved");
    // Warmed first: this loader reads the vehicle encyclopedia, the expected
    // values and the region's mark bars through caches a running server already
    // holds, and counting their first fill would measure the process's age.
    await loadPlayerTanks(REGION, PLAYER, TankBattleMode.Random, null);
    const start = performance.now();
    const { tally } = await tallyQueries(() =>
      loadPlayerTanks(REGION, PLAYER, TankBattleMode.Random, null),
    );
    const timing = net(
      performance.now() - start,
      tally.statements.length,
      latency as Latency,
    );
    console.log(describeNet("garage", timing));
    // Four, measured 2026-12-31 on a 611-vehicle garage: the player's own row
    // with its snapshots, the garage, the per-mode rows and the loadouts the
    // marks are read from. Set ON the measurement: a garage is the one list
    // where a read per row would be invisible on a small account and ruinous on
    // a large one, and 611 is what the heaviest ones hold.
    assert.ok(
      tally.statements.length <= 4,
      `the garage issued ${tally.statements.length} statements where four were measured. Anything more is a read per vehicle rather than one for the set.`,
    );
    assert.ok(
      timing.netMs <= NET_BUDGET_MS.garage,
      `the garage cost ${timing.netMs}ms net, over its ceiling of ${NET_BUDGET_MS.garage}ms. That is time spent computing, with the ${timing.statements} round trip(s) already subtracted.`,
    );
  });

  test("Statements: recent battles does not read per battle", async () => {
    assert.ok(accountId, "subject not resolved");
    const start = performance.now();
    const { tally } = await tallyQueries(() =>
      recentBattlesOf(REGION, accountId as number),
    );
    const timing = net(
      performance.now() - start,
      tally.statements.length,
      latency as Latency,
    );
    console.log(describeNet("recent battles", timing));
    // One, measured 2026-12-28: the rows and their participants come back
    // together. Set on the measurement rather than above it, because a ceiling
    // with invisible headroom guards nothing: a read per battle is the shape
    // this exists to catch, and it passes a warm timing before it collapses
    // under load.
    assert.ok(
      tally.statements.length <= 1,
      `recent battles issued ${tally.statements.length} statements where one was measured. Anything more is a read per battle rather than one for the set.`,
    );
    assert.ok(
      timing.netMs <= NET_BUDGET_MS.battles,
      `recent battles cost ${timing.netMs}ms net, over its ceiling of ${NET_BUDGET_MS.battles}ms. That is time spent computing, with the ${timing.statements} round trip(s) already subtracted, so it is the code rather than the distance to the database.`,
    );
    if (timing.netMs > LATENCY.INSTANT) {
      console.log(
        `      ${timing.netMs - LATENCY.INSTANT}ms over the ${LATENCY.INSTANT}ms target`,
      );
    }
  });

  test("Statements: clan members does not read per member", async () => {
    assert.ok(clanId, "subject not resolved");
    const start = performance.now();
    const { tally } = await tallyQueries(() =>
      getClanMembersCached(REGION, clanId as number),
    );
    const timing = net(
      performance.now() - start,
      tally.statements.length,
      latency as Latency,
    );
    console.log(describeNet("clan members", timing));
    // One, measured 2026-12-28, on the path a reader takes: the roster is
    // stored, so this is the single read of it. A cold roster goes to
    // Wargaming and is a different question, which `before` keeps out of here
    // by failing if the clan is absent.
    assert.ok(
      tally.statements.length <= 1,
      `clan members issued ${tally.statements.length} statements where one was measured. Anything more is a read per member, on the roster behind the slowest page on the site.`,
    );
    assert.ok(
      timing.netMs <= NET_BUDGET_MS.members,
      `clan members cost ${timing.netMs}ms net, over its ceiling of ${NET_BUDGET_MS.members}ms. That is time spent computing, with the ${timing.statements} round trip(s) already subtracted, so it is the code rather than the distance to the database.`,
    );
    if (timing.netMs > LATENCY.INSTANT) {
      console.log(
        `      ${timing.netMs - LATENCY.INSTANT}ms over the ${LATENCY.INSTANT}ms target`,
      );
    }
  });
}
