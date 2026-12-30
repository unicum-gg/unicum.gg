import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  computeMR,
  isRatedMode,
  MODE_RATING_ANCHORS,
  modeScore,
  modeWinrateColor,
  mrColor,
  MR_VOLUME_K,
  RATED_MODES,
  RatedMode,
} from "./mode-ratings";
import { RatingColor } from "./ratings";

const LADDER = Object.values(RatingColor);
const OFFSETS = [-0.06, -0.04, -0.02, 0.02, 0.05, 0.08, 0.12, 0.17];

describe("computeMR", () => {
  test("is null with no battle in the mode", () => {
    assert.equal(computeMR(RatedMode.Skirmish, { battles: 0, wins: 0, avgXp: 0 }), null);
  });

  for (const mode of RATED_MODES) {
    test(`a player whose braked score is the ${mode} median reads 1000`, () => {
      // At 900 battles the brake is 0.9, so both axes sit at scoreBase / 0.9 of
      // the mode's medians and the braked score equals scoreBase exactly.
      const { xpBase, wrBase, scoreBase } = MODE_RATING_ANCHORS[mode];
      const battles = 900;
      const ratio = scoreBase / 0.9;
      const inputs = { battles, wins: wrBase * ratio * battles, avgXp: xpBase * ratio };
      assert.ok(Math.abs(modeScore(mode, inputs) - scoreBase) < 1e-12);
      assert.equal(computeMR(mode, inputs), 1000);
    });
  }

  test("weighs the two axes equally and brakes on volume", () => {
    const { xpBase, wrBase, scoreBase } = MODE_RATING_ANCHORS[RatedMode.Rampage];
    const battles = MR_VOLUME_K;
    // Twice the median XP, median win rate, at half volume credit:
    // (0.5 * 2 + 0.5 * 1) * 0.5 = 0.75.
    const score = modeScore(RatedMode.Rampage, {
      battles,
      wins: wrBase * battles,
      avgXp: 2 * xpBase,
    });
    assert.ok(Math.abs(score - 0.75) < 1e-12);
    assert.equal(
      computeMR(RatedMode.Rampage, { battles, wins: wrBase * battles, avgXp: 2 * xpBase }),
      Math.round((1000 * 0.75) / scoreBase),
    );
  });

  test("the same per-battle figures rate higher with more battles", () => {
    const { xpBase, wrBase } = MODE_RATING_ANCHORS[RatedMode.Skirmish];
    const at = (battles: number) =>
      computeMR(RatedMode.Skirmish, { battles, wins: wrBase * battles, avgXp: xpBase }) as number;
    assert.ok(at(100) < at(1000));
    assert.ok(at(1000) < at(10_000));
  });
});

describe("isRatedMode", () => {
  test("accepts the API's column prefixes and refuses ranked", () => {
    assert.equal(isRatedMode("fallout"), true);
    assert.equal(isRatedMode("cw_absolute"), true);
    assert.equal(isRatedMode("ranked"), false);
    assert.equal(isRatedMode("random"), false);
  });
});

describe("mrColor", () => {
  test("moves up one band exactly at each threshold", () => {
    const thresholds = [460, 590, 750, 1080, 1310, 1490, 1610, 1700];
    thresholds.forEach((threshold, i) => {
      assert.equal(mrColor(threshold - 1), LADDER[i]);
      assert.equal(mrColor(threshold), LADDER[i + 1]);
    });
  });

  test("paints the median of every mode as Average", () => {
    assert.equal(mrColor(1000), RatingColor.Average);
  });
});

describe("modeWinrateColor", () => {
  for (const mode of RATED_MODES) {
    test(`${mode} thresholds sit on the 0.0001 grid around its own median`, () => {
      const { wrBase } = MODE_RATING_ANCHORS[mode];
      assert.equal(modeWinrateColor(mode, wrBase), RatingColor.Average);
      OFFSETS.forEach((offset, i) => {
        const threshold = Math.round((wrBase + offset) * 10_000) / 10_000;
        assert.equal(modeWinrateColor(mode, threshold), LADDER[i + 1], `at ${threshold}`);
        assert.equal(
          modeWinrateColor(mode, threshold - 0.00005),
          LADDER[i],
          `just below ${threshold}`,
        );
      });
    });
  }

  test("a Rampage win rate of 38.23% is past the threshold the float sum missed", () => {
    assert.equal(modeWinrateColor(RatedMode.Rampage, 0.3823), RatingColor.BelowAvg);
    assert.equal(modeWinrateColor(RatedMode.Rampage, 0.38229), RatingColor.Bad);
  });

  test("does not paint Rampage red for sitting at its multi-team median", () => {
    assert.equal(modeWinrateColor(RatedMode.Rampage, 0.4223), RatingColor.Average);
    assert.equal(modeWinrateColor(RatedMode.ClanWarsVI, 0.5321), RatingColor.Average);
  });
});
