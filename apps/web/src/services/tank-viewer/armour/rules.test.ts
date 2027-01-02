import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { odds, resolve } from "./rules";
import type { Shot } from "./index";

const AP: Shot = { penetration: 250, caliber: 130, normalisation: 5, ricochet: 70, kind: "ARMOR_PIERCING" };
const HEAT: Shot = { ...AP, normalisation: 0, ricochet: 80, kind: "HOLLOW_CHARGE" };

describe("resolve", () => {
  test("a hole in the hull is an opening, with nothing to beat", () => {
    const step = resolve(AP, 0, 30);
    assert.equal(step.opening, true);
    assert.equal(step.effective, 0);
    assert.equal(step.ricochet, false);
  });

  test("a calibre three times the plate overmatches it and cannot glance off", () => {
    // 130 mm against 20 mm at 85°: past any ricochet angle, and still through.
    const step = resolve(AP, 20, 85);
    assert.equal(step.overmatch, true);
    assert.equal(step.ricochet, false);
  });

  test("just under three calibres is not an overmatch", () => {
    assert.equal(resolve(AP, 44, 10).overmatch, false);
    assert.equal(resolve(AP, 43, 10).overmatch, true);
  });

  test("a shell past its ricochet angle glances off", () => {
    const step = resolve(AP, 100, 75);
    assert.equal(step.ricochet, true);
    assert.equal(step.effective, Infinity);
  });

  test("the two-calibre rule straightens a solid shot further", () => {
    // 130 mm against 60 mm: over twice the plate, so 5° grows by 1.4 x 130 / 120.
    const step = resolve(AP, 60, 30);
    assert.ok(Math.abs(step.straighten - (5 * 1.4 * 130) / 120) < 1e-9);
  });

  test("a shaped charge takes none of the calibre rules", () => {
    const step = resolve(HEAT, 20, 60);
    assert.equal(step.overmatch, false);
    assert.equal(step.straighten, 0);
  });

  test("a square hit reads the plate at its own thickness", () => {
    assert.equal(resolve(AP, 100, 0).effective, 100);
  });
});

describe("odds", () => {
  test("is a share bounded by the penetration roll", () => {
    assert.equal(odds(250, 100), 1);
    assert.equal(odds(250, 400), 0);
    assert.equal(odds(250, 250), 0.5);
  });
});
