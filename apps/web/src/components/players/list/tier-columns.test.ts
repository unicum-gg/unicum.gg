import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { TOP_TIERS_FROM_SM, tierColumnClass } from "./tier-columns";

describe("tierColumnClass", () => {
  const tiers = [5, 6, 7, 8, 9, 10, 11];

  test("hides every tier on a phone, the top ones coming back from sm", () => {
    const classes = tiers.map((_, i) => tierColumnClass(tiers.length, i, false));
    assert.deepEqual(classes, [
      "hidden xl:table-cell",
      "hidden xl:table-cell",
      "hidden xl:table-cell",
      "hidden xl:table-cell",
      "hidden sm:table-cell",
      "hidden sm:table-cell",
      "hidden sm:table-cell",
    ]);
    assert.equal(
      classes.filter((c) => c === "hidden sm:table-cell").length,
      TOP_TIERS_FROM_SM,
    );
  });

  test("always shows the column the board is sorted by", () => {
    assert.equal(tierColumnClass(tiers.length, 0, true), "");
    assert.equal(tierColumnClass(tiers.length, 6, true), "");
  });

  test("a board with fewer tiers than the sm allowance shows them all from sm", () => {
    assert.deepEqual(
      [0, 1].map((i) => tierColumnClass(2, i, false)),
      ["hidden sm:table-cell", "hidden sm:table-cell"],
    );
  });
});
