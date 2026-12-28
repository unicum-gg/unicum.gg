import assert from "node:assert/strict";
import test, { before } from "node:test";

import { recentBattlesOf } from "@unicum.gg/core/battles/read";
import { getClanByTagCached } from "@unicum.gg/core/clans/repository";
import { getClanMembersCached } from "@unicum.gg/core/clans/repository/members";
import { tallyQueries } from "@unicum.gg/core/db/query-tally";
import { loadPlayerInitialData } from "@unicum.gg/core/players/initial-data";
import { Region } from "@unicum.gg/wargaming";

/**
 * How many SQL statements each loader on the critical path may issue.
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
 * Each ceiling is a debt with its amount written down, never a permission.
 * Lower one whenever a change earns it. Raising one is allowed exactly when the
 * extra statements buy something the commit explains.
 */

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
export function queryBudgetTests(): void {
  let accountId: number | null = null;
  let clanId: number | null = null;

  before(async () => {
    // Resolved outside every tally: finding the account is the profile's own
    // first read and is counted in its case below, so paying for it again here
    // would double-count it everywhere.
    const initial = await loadPlayerInitialData(REGION, { nickname: PLAYER });
    accountId = initial.player?.accountId ?? null;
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
    const { tally } = await tallyQueries(() =>
      loadPlayerInitialData(REGION, { nickname: PLAYER }),
    );
    console.log(
      `  player initial data: ${tally.statements.length} statement(s)`,
    );
    // One, because `1d7a6e4db` folded the whole profile into a single query
    // with its CTEs. It was several reads in series before, each paying its own
    // round trip, and that is the property this guards: a second statement here
    // means the fold came undone.
    assert.equal(
      tally.statements.length,
      1,
      `the profile's initial read issued ${tally.statements.length} statements instead of one. Each extra one is a round trip on the busiest endpoint of the site.`,
    );
  });

  test("Statements: recent battles does not read per battle", async () => {
    assert.ok(accountId, "subject not resolved");
    const { tally } = await tallyQueries(() =>
      recentBattlesOf(REGION, accountId as number),
    );
    console.log(`  recent battles: ${tally.statements.length} statement(s)`);
    // One, measured 2026-12-28: the rows and their participants come back
    // together. Set on the measurement rather than above it, because a ceiling
    // with invisible headroom guards nothing: a read per battle is the shape
    // this exists to catch, and it passes a warm timing before it collapses
    // under load.
    assert.ok(
      tally.statements.length <= 1,
      `recent battles issued ${tally.statements.length} statements where one was measured. Anything more is a read per battle rather than one for the set.`,
    );
  });

  test("Statements: clan members does not read per member", async () => {
    assert.ok(clanId, "subject not resolved");
    const { tally } = await tallyQueries(() =>
      getClanMembersCached(REGION, clanId as number),
    );
    console.log(`  clan members: ${tally.statements.length} statement(s)`);
    // One, measured 2026-12-28, on the path a reader takes: the roster is
    // stored, so this is the single read of it. A cold roster goes to
    // Wargaming and is a different question, which `before` keeps out of here
    // by failing if the clan is absent.
    assert.ok(
      tally.statements.length <= 1,
      `clan members issued ${tally.statements.length} statements where one was measured. Anything more is a read per member, on the roster behind the slowest page on the site.`,
    );
  });
}
