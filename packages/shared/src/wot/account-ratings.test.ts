import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  prColor,
  WTR_STAGES,
  wtrColor,
  WtrGroup,
  wtrStage,
} from "./account-ratings";
import { ratingScale, RatingScale } from "./rating-scales";
import { RatingColor } from "./ratings";

const STAGE_EDGES = Object.values(WTR_STAGES).flat();

describe("WTR_STAGES", () => {
  test("holds fifteen levels in strictly ascending order from zero", () => {
    assert.equal(STAGE_EDGES.length, 15);
    assert.equal(STAGE_EDGES[0], 0);
    for (let i = 1; i < STAGE_EDGES.length; i++) {
      assert.ok(STAGE_EDGES[i] > STAGE_EDGES[i - 1]);
    }
  });
});

describe("wtrStage", () => {
  test("is null below zero", () => {
    assert.equal(wtrStage(-1), null);
  });

  test("starts each level exactly on its edge", () => {
    assert.deepEqual(wtrStage(0), { group: WtrGroup.Bronze, level: 1 });
    assert.deepEqual(wtrStage(1399), { group: WtrGroup.Bronze, level: 3 });
    assert.deepEqual(wtrStage(1400), { group: WtrGroup.Silver, level: 1 });
    assert.deepEqual(wtrStage(5400), { group: WtrGroup.Ace, level: 1 });
    assert.deepEqual(wtrStage(9899), { group: WtrGroup.Legend, level: 2 });
    assert.deepEqual(wtrStage(25_000), { group: WtrGroup.Legend, level: 3 });
  });
});

describe("wtrColor", () => {
  test("every colour boundary is one of the client's level edges", () => {
    const boundaries = ratingScale(RatingScale.Wtr)
      .bands.slice(1)
      .map((band) => band.from as number);
    assert.equal(boundaries.length, 8);
    for (const boundary of boundaries) {
      assert.ok(STAGE_EDGES.includes(boundary), `${boundary} is not a WTR level edge`);
    }
  });

  test("never changes colour in the middle of a level", () => {
    for (let i = 0; i < STAGE_EDGES.length; i++) {
      const from = STAGE_EDGES[i];
      const to = STAGE_EDGES[i + 1] ?? 12_000;
      const color = wtrColor(from);
      for (let value = from; value < to; value += 50) {
        assert.equal(wtrColor(value), color, `${value} inside the level starting at ${from}`);
      }
    }
  });

  test("changes colour at Ace I and at Legend I, the two group boundaries", () => {
    assert.equal(wtrColor(5399), RatingColor.Average);
    assert.equal(wtrColor(5400), RatingColor.Good);
    assert.equal(wtrColor(7999), RatingColor.Super);
    assert.equal(wtrColor(8000), RatingColor.Excellent);
  });
});

describe("prColor", () => {
  test("moves up one band exactly at each measured threshold", () => {
    const thresholds = [2000, 3100, 4200, 5400, 6600, 7500, 8700, 9600];
    const ladder = Object.values(RatingColor);
    thresholds.forEach((threshold, i) => {
      assert.equal(prColor(threshold - 1), ladder[i]);
      assert.equal(prColor(threshold), ladder[i + 1]);
    });
  });

  test("its thresholds are rounded to the hundred", () => {
    for (const band of ratingScale(RatingScale.Pr).bands.slice(1)) {
      assert.equal((band.from as number) % 100, 0);
    }
  });
});
