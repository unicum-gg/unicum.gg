import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { buildPlayerTankCounts, tankCountAtTier } from "./tank-counts";
import {
  isTanksBoardSort,
  parseTanksBoardSort,
  TANKS_BOARD_SORT_TOTAL,
  tanksBoardSortForTier,
} from "../constants/tanks-board";

const TIERS: Record<number, number> = { 1: 1, 6: 6, 8: 8, 10: 10, 11: 11, 12: 8 };
const tierOf = (tankId: number): number | null => TIERS[tankId] ?? null;

describe("buildPlayerTankCounts", () => {
  test("an empty garage counts nothing", () => {
    assert.deepEqual(buildPlayerTankCounts([], tierOf), { byTier: [], total: 0 });
  });

  test("files each tank under its tier, every tier included", () => {
    const counts = buildPlayerTankCounts(
      [
        { tankId: 1, battles: 3 },
        { tankId: 8, battles: 120 },
        { tankId: 12, battles: 40 },
        { tankId: 11, battles: 9 },
      ],
      tierOf,
    );
    assert.equal(counts.total, 4);
    assert.equal(tankCountAtTier(counts.byTier, 1), 1);
    assert.equal(tankCountAtTier(counts.byTier, 8), 2);
    assert.equal(tankCountAtTier(counts.byTier, 11), 1);
    assert.equal(counts.byTier.length, 11);
  });

  test("a tank with no battle is not one the account has played", () => {
    const counts = buildPlayerTankCounts([{ tankId: 10, battles: 0 }], tierOf);
    assert.equal(counts.total, 0);
  });

  test("a tank read twice counts once", () => {
    const counts = buildPlayerTankCounts(
      [
        { tankId: 10, battles: 50 },
        { tankId: 10, battles: 51 },
      ],
      tierOf,
    );
    assert.equal(counts.total, 1);
    assert.equal(tankCountAtTier(counts.byTier, 10), 1);
  });

  test("a tank the catalogue cannot place stays out of the total too", () => {
    const counts = buildPlayerTankCounts(
      [
        { tankId: 999, battles: 10 },
        { tankId: 6, battles: 10 },
      ],
      tierOf,
    );
    assert.equal(counts.total, 1);
    assert.equal(
      counts.byTier.reduce((a, b) => a + b, 0),
      counts.total,
    );
  });
});

describe("tankCountAtTier", () => {
  test("out of range and nonsense tiers answer zero", () => {
    assert.equal(tankCountAtTier([1, 2], 3), 0);
    assert.equal(tankCountAtTier([1, 2], 0), 0);
    assert.equal(tankCountAtTier([1, 2], 1.5), 0);
  });
});

describe("the tanks board sort", () => {
  test("is the total or one tier", () => {
    assert.equal(parseTanksBoardSort(TANKS_BOARD_SORT_TOTAL), null);
    assert.equal(parseTanksBoardSort(tanksBoardSortForTier(11)), 11);
    assert.equal(isTanksBoardSort("battles"), false);
  });
});
