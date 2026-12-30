import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  buildPlayerMarkCounts,
  emptyMarkCounts,
  markCountAtTier,
  markCountOverTiers,
} from "./mark-counts";
import { MIN_MARKS_TIER } from "../constants/marks";

const TIERS: Record<number, number> = {
  1: 1,
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  8: 8,
  10: 10,
  11: 11,
};

const tierOf = (tankId: number): number | null => TIERS[tankId] ?? null;

describe("buildPlayerMarkCounts", () => {
  test("an empty garage counts nothing", () => {
    assert.deepEqual(buildPlayerMarkCounts([], tierOf), emptyMarkCounts());
  });

  test("files each mark under its level and its tier", () => {
    const counts = buildPlayerMarkCounts(
      [
        [10, 3],
        [11, 3],
        [8, 2],
        [5, 1],
        [5, 0],
      ],
      tierOf,
    );
    assert.deepEqual(counts.mark3, { byTier: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1], total: 2 });
    assert.deepEqual(counts.mark2, { byTier: [0, 0, 0, 0, 0, 0, 0, 1], total: 1 });
    assert.deepEqual(counts.mark1, { byTier: [0, 0, 0, 0, 1], total: 1 });
    assert.equal(counts.known, 5);
  });

  test("ignores marks below tier V, which are battle counts in the wrong column", () => {
    assert.equal(MIN_MARKS_TIER, 5);
    const counts = buildPlayerMarkCounts(
      [
        [1, 3],
        [2, 2],
        [3, 1],
        [4, 3],
        [4, 0],
      ],
      tierOf,
    );
    assert.deepEqual(counts, emptyMarkCounts());
  });

  test("counts tier V, the lowest tier the game marks", () => {
    const counts = buildPlayerMarkCounts([[5, 3]], tierOf);
    assert.equal(counts.mark3.total, 1);
    assert.equal(counts.known, 1);
  });

  test("drops a level outside 0 to 3 rather than clamping it", () => {
    const counts = buildPlayerMarkCounts(
      [
        [10, 4],
        [10, -1],
        [10, 2.5],
        [10, 17],
      ],
      tierOf,
    );
    assert.deepEqual(counts, emptyMarkCounts());
  });

  test("leaves out a vehicle the catalogue does not place, from known too", () => {
    const counts = buildPlayerMarkCounts([[999, 3]], tierOf);
    assert.deepEqual(counts, emptyMarkCounts());
  });

  test("the total of every level equals the sum of its tiers", () => {
    const counts = buildPlayerMarkCounts(
      [
        [10, 3],
        [10, 3],
        [8, 3],
        [4, 3],
      ],
      tierOf,
    );
    const sum = counts.mark3.byTier.reduce((a, b) => a + b, 0);
    assert.equal(counts.mark3.total, sum);
    assert.equal(sum, 3);
  });
});

describe("markCountAtTier", () => {
  test("reads tier n at index n - 1 and answers 0 out of range", () => {
    const byTier = [0, 0, 0, 0, 2, 0, 0, 0, 0, 7];
    assert.equal(markCountAtTier(byTier, 5), 2);
    assert.equal(markCountAtTier(byTier, 10), 7);
    assert.equal(markCountAtTier(byTier, 11), 0);
    assert.equal(markCountAtTier(byTier, 0), 0);
    assert.equal(markCountAtTier(byTier, 1.5), 0);
  });

  test("sums over several tiers", () => {
    assert.equal(markCountOverTiers([0, 0, 0, 0, 2, 0, 0, 0, 0, 7, 1], [10, 11, 12]), 8);
  });
});
