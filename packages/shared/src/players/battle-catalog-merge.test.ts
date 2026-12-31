import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  catalogTotalFor,
  mergeCountedFacets,
  mergeRankedBattlePages,
} from "./battle-catalog-merge";

const at = (seconds: number) => new Date(seconds * 1000);
const row = (id: string, sortRank: number, startedAt = at(0)) => ({
  arenaUniqueId: id,
  sortRank,
  startedAt,
});

describe("mergeRankedBattlePages", () => {
  test("rebuilds one order out of the realms' own", () => {
    const eu = [row("eu-1", 9000), row("eu-2", 3000)];
    const na = [row("na-1", 5000), row("na-2", 1000)];
    assert.deepEqual(
      mergeRankedBattlePages([eu, na], 10, 0).map((r) => r.arenaUniqueId),
      ["eu-1", "na-1", "eu-2", "na-2"],
    );
  });

  test("a realm holding nothing contributes nothing", () => {
    // China holds no battle at all and is read like the others.
    const eu = [row("eu-1", 9000)];
    assert.deepEqual(
      mergeRankedBattlePages([eu, [], []], 10, 0).map((r) => r.arenaUniqueId),
      ["eu-1"],
    );
  });

  test("pages across the realms without losing or repeating a row", () => {
    const eu = [row("eu-1", 90), row("eu-2", 70), row("eu-3", 50)];
    const na = [row("na-1", 80), row("na-2", 60), row("na-3", 40)];
    const first = mergeRankedBattlePages([eu, na], 2, 0);
    const second = mergeRankedBattlePages([eu, na], 2, 2);
    const third = mergeRankedBattlePages([eu, na], 2, 4);
    assert.deepEqual(first.map((r) => r.arenaUniqueId), ["eu-1", "na-1"]);
    assert.deepEqual(second.map((r) => r.arenaUniqueId), ["eu-2", "na-2"]);
    assert.deepEqual(third.map((r) => r.arenaUniqueId), ["eu-3", "na-3"]);
    const seen = [...first, ...second, ...third].map((r) => r.arenaUniqueId);
    assert.equal(new Set(seen).size, 6);
  });

  test("a page one realm fills on its own is still whole", () => {
    // The reason each realm is asked for `offset + limit` rather than `limit`:
    // Europe holds 3,777 of the 5,522 recordings and routinely owns a page.
    const eu = [row("eu-1", 90), row("eu-2", 80), row("eu-3", 70)];
    const na = [row("na-1", 10)];
    assert.deepEqual(
      mergeRankedBattlePages([eu, na], 3, 0).map((r) => r.arenaUniqueId),
      ["eu-1", "eu-2", "eu-3"],
    );
  });

  test("breaks a tie on the date, then on the id, so a row cannot shift between pages", () => {
    // Same rank and same second across two realms: without the last tie-break
    // the order is whatever the merge saw first, so one row could land on two
    // pages and another on none.
    const eu = [row("b", 100, at(5))];
    const na = [row("a", 100, at(5))];
    assert.deepEqual(
      mergeRankedBattlePages([eu, na], 10, 0).map((r) => r.arenaUniqueId),
      ["a", "b"],
    );
    assert.deepEqual(
      mergeRankedBattlePages([na, eu], 10, 0).map((r) => r.arenaUniqueId),
      ["a", "b"],
    );
  });

  test("the newer of two equal ranks comes first", () => {
    const eu = [row("old", 100, at(1)), row("new", 100, at(9))];
    assert.deepEqual(
      mergeRankedBattlePages([eu], 10, 0).map((r) => r.arenaUniqueId),
      ["new", "old"],
    );
  });

  test("answers nothing past the end rather than throwing", () => {
    assert.deepEqual(mergeRankedBattlePages([[row("a", 1)]], 10, 50), []);
    assert.deepEqual(mergeRankedBattlePages([], 10, 0), []);
  });
});

describe("mergeCountedFacets", () => {
  const byValue = (v: string) => v;

  test("sums the realms' counts per value rather than listing it twice", () => {
    // Himmelsdorf is one map, played on every realm: four chips for it is not
    // a filter.
    const merged = mergeCountedFacets(
      [
        [{ value: "himmelsdorf", count: 10 }, { value: "malinovka", count: 4 }],
        [{ value: "himmelsdorf", count: 3 }],
      ],
      byValue,
    );
    assert.deepEqual(merged, [
      { value: "himmelsdorf", count: 13 },
      { value: "malinovka", count: 4 },
    ]);
  });

  test("orders by count, most battles first", () => {
    const merged = mergeCountedFacets(
      [[{ value: "a", count: 1 }], [{ value: "b", count: 9 }]],
      byValue,
    );
    assert.deepEqual(merged.map((f) => f.value), ["b", "a"]);
  });

  test("keys on what the caller says, not on the whole value", () => {
    // Vehicles carry a name beside their id, and the same tank reaches this
    // from four realms' own catalogues.
    const merged = mergeCountedFacets(
      [
        [{ value: { id: 1, name: "IS-7" }, count: 2 }],
        [{ value: { id: 1, name: "IS-7" }, count: 5 }],
      ],
      (v) => v.id,
    );
    assert.deepEqual(merged, [{ value: { id: 1, name: "IS-7" }, count: 7 }]);
  });

  test("does not mutate the lists it was given", () => {
    const list = [{ value: "a", count: 1 }];
    mergeCountedFacets([list, [{ value: "a", count: 4 }]], byValue);
    assert.equal(list[0].count, 1);
  });

  test("answers an empty list for no realms", () => {
    assert.deepEqual(mergeCountedFacets([], byValue), []);
  });
});

describe("catalogTotalFor", () => {
  // The realms as they stood on 2026-12-31.
  const byRegion = [
    { region: "eu", count: 1896 },
    { region: "na", count: 1233 },
    { region: "asia", count: 58 },
    { region: "cn", count: 0 },
  ];

  test("adds every realm when a reader has narrowed to none", () => {
    assert.equal(catalogTotalFor(byRegion), 3187);
  });

  test("answers the chosen realm's own count, not the sum", () => {
    // The counts are taken without the realm filter so the other chips keep
    // their numbers, which is exactly what makes summing them here wrong:
    // "3,187 battles" over a list of Asia's 58, and a pager offering 63 pages
    // of which 2 exist.
    assert.equal(catalogTotalFor(byRegion, "asia"), 58);
    assert.equal(catalogTotalFor(byRegion, "eu"), 1896);
  });

  test("answers zero for a realm holding nothing, rather than everything", () => {
    assert.equal(catalogTotalFor(byRegion, "cn"), 0);
  });

  test("answers zero for a realm the list does not hold", () => {
    assert.equal(catalogTotalFor(byRegion, "ru"), 0);
  });
});
