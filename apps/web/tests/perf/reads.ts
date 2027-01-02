import assert from "node:assert/strict";
import test from "node:test";

import { catalogBattles, catalogFacets, countCatalogBattles } from "@unicum.gg/core/battles/catalog";
import { tallyQueries } from "@unicum.gg/core/db/query-tally";
import { getMarksBoard } from "@unicum.gg/core/players/marks-board";
import { readPortalCalendar } from "@unicum.gg/core/portal-events/read";
import { getPlayerTournaments, getTournament, listTournaments } from "@unicum.gg/core/tournaments/read";
import { getTopRampage } from "@unicum.gg/core/wargaming/wot/players/rampage";
import { getVehicleEncyclopedia } from "@unicum.gg/core/wargaming/wot/tanks/encyclopedia";
import { DEFAULT_BATTLE_CATALOG_SORT } from "@unicum.gg/shared";
import { Region } from "@unicum.gg/wargaming";

const REGION = (process.env.TEST_REGION ?? "eu") as Region;
const PLAYER = process.env.TEST_PLAYER ?? "Straik";

/**
 * The read paths the per-module tests check found changed with no test on the
 * history of main (2026-12-31): pages and endpoints whose logic is SQL, so the
 * statement count is the property worth pinning. Every figure was measured on
 * EU that day and is set ON the measurement.
 *
 * Each count was also checked to be FIXED rather than per row before being
 * written down: the catalogue issues 5 for a page of 5 and a page of 50, and a
 * tournament 9 whether it holds 9,111 teams or none. A count that grew with
 * the rows would be the bug this exists to catch, not a figure to pin.
 */
async function count(fn: () => Promise<unknown>): Promise<number> {
  const { tally } = await tallyQueries(fn);
  return tally.statements.length;
}

export function readsTests(): void {
  test("Statements: the replay catalogue's page, count and facets", async () => {
    assert.equal(await count(() => catalogBattles(REGION, {}, DEFAULT_BATTLE_CATALOG_SORT, 50, 0)), 5);
    assert.equal(await count(() => catalogBattles(REGION, {}, DEFAULT_BATTLE_CATALOG_SORT, 5, 0)), 5);
    assert.equal(await count(() => countCatalogBattles(REGION, {})), 1);
    // The vehicle catalogue names the tank chips, and it is a process cache:
    // cold it is a second statement, warm it is none, so the count depended
    // on whether an earlier test had read it (2 alone, 1 in the full suite).
    // Warmed first, so what is pinned is the facets' own cost.
    await getVehicleEncyclopedia(REGION);
    // One statement, and the slowest read in this file (2.2s on EU): the
    // facets group the whole catalogue. Not a statement problem, written down
    // so it is not mistaken for one.
    assert.equal(await count(() => catalogFacets(REGION)), 1);
  });

  test("Statements: the tournament list, one tournament, and a player's record", async () => {
    let first: number | null = null;
    const listed = await count(async () => {
      const list = await listTournaments(REGION, {});
      first = list.results[0]?.id ?? null;
    });
    assert.equal(listed, 5);
    assert.ok(first, `no tournament on ${REGION}: this measured an empty list`);
    assert.equal(await count(() => getTournament(REGION, first as number)), 9);
    assert.equal(await count(() => getPlayerTournaments(REGION, PLAYER)), 2);
  });

  test("Statements: the Rampage and marks boards are ONE query each", async () => {
    assert.equal(await count(() => getTopRampage(REGION, 100)), 1);
    assert.equal(await count(() => getMarksBoard(REGION, { limit: 100 })), 1);
  });

  test("Statements: the calendar reads its two sources and their articles in three", async () => {
    assert.equal(await count(() => readPortalCalendar(REGION)), 3);
  });
}
