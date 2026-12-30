import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  ratingScale,
  ratingScales,
  RatingScale,
  RatingScaleUnit,
} from "./rating-scales";
import { RATING_COLOR_HEX } from "./ratings";

function edges(scale: RatingScale): number[] {
  return ratingScale(scale)
    .bands.slice(1)
    .map((band) => band.from as number);
}

/** The grid each published scale is written on, in its published unit. */
function gridOf(unit: RatingScaleUnit): number {
  if (unit === RatingScaleUnit.Percent) return 0.01;
  if (unit === RatingScaleUnit.Stars) return 0.01;
  return 1;
}

describe("ratingScale", () => {
  test("covers every scale the enum declares", () => {
    assert.deepEqual(
      ratingScales().map((info) => info.scale),
      Object.values(RatingScale),
    );
  });

  for (const scale of Object.values(RatingScale)) {
    test(`${scale} has no colour repeated and its bands chain without gaps`, () => {
      const { bands } = ratingScale(scale);
      const colors = bands.map((band) => band.color);
      assert.equal(new Set(colors).size, colors.length, `colours: ${colors.join(",")}`);
      assert.ok(bands.length >= 8, `only ${bands.length} bands`);
      assert.equal(bands[bands.length - 1].to, null);
      for (let i = 1; i < bands.length; i++) {
        assert.equal(bands[i].from, bands[i - 1].to);
        assert.ok((bands[i].from as number) > ((bands[i - 1].from ?? -Infinity) as number));
      }
      for (const band of bands) assert.equal(band.hex, RATING_COLOR_HEX[band.color]);
    });

    test(`${scale} publishes every boundary on its own grid`, () => {
      const info = ratingScale(scale);
      const grid = gridOf(info.unit);
      for (const edge of edges(scale)) {
        const steps = edge / grid;
        assert.ok(
          Math.abs(steps - Math.round(steps)) < 1e-6,
          `${edge} is off the ${grid} grid`,
        );
        assert.equal(edge, Number(edge.toFixed(2)));
      }
    });
  }

  test("WN8 boundaries are exactly the thresholds of wn8Color", () => {
    assert.deepEqual(edges(RatingScale.Wn8), [300, 600, 900, 1250, 1600, 1900, 2350, 2900]);
    assert.equal(ratingScale(RatingScale.Wn8).bands[0].from, null);
  });

  test("a win rate scale is published in percent, opening at zero", () => {
    const info = ratingScale(RatingScale.Winrate);
    assert.equal(info.unit, RatingScaleUnit.Percent);
    assert.equal(info.bands[0].from, 0);
    assert.deepEqual(edges(RatingScale.Winrate), [45, 47, 49, 52, 54, 56, 60, 65]);
  });

  test("the Rampage win rate scale has nine distinct bands around its 42.23% median", () => {
    // The float bug this guards: 0.4223 - 0.04 is 0.38229999999999997, which
    // once made the bisection return one band eight times over.
    const info = ratingScale(RatingScale.RampageWinrate);
    assert.equal(info.bands.length, 9);
    assert.deepEqual(
      edges(RatingScale.RampageWinrate),
      [36.23, 38.23, 40.23, 44.23, 47.23, 50.23, 54.23, 59.23],
    );
  });

  test("the star rating scale starts at Bad and stops at five stars", () => {
    const info = ratingScale(RatingScale.StarRating);
    assert.equal(info.bands.length, 8);
    assert.equal(info.bands[0].from, 0);
    assert.deepEqual(edges(RatingScale.StarRating), [2, 2.75, 3.25, 3.65, 4.05, 4.35, 4.6]);
  });

  test("returns the same object on a second call", () => {
    assert.equal(ratingScale(RatingScale.Wnx), ratingScale(RatingScale.Wnx));
  });
});
