import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { type Layer, settle } from "./probe";
import { resolve } from "./rules";
import { NOT_ARMOUR, OUTCOME } from "./colours";
import type { Shot } from "./index";

const AP: Shot = { penetration: 250, caliber: 130, normalisation: 5, ricochet: 70, kind: "ARMOR_PIERCING" };

function layer(
  thickness: number,
  angle: number,
  facts: Partial<Pick<Layer, "spaced" | "module" | "optic">> = {},
  shot: Shot = AP,
): Layer {
  const isModule = facts.module ?? false;
  return {
    part: "Hull",
    name: "armor_1",
    thickness,
    spaced: facts.spaced ?? false,
    module: isModule,
    optic: facts.optic ?? false,
    angle,
    step: isModule ? null : resolve(shot, thickness, angle),
  };
}

describe("settle", () => {
  test("spaced armour with nothing behind it reaches nothing to damage", () => {
    // The readout the fix was for: an overmatched 20 mm track, nothing after.
    const impact = settle([layer(20, 7, { spaced: true })], AP);
    assert.equal(impact.outcome, "screen");
    assert.equal(impact.odds, null);
    assert.equal(impact.effective, null);
    assert.equal(impact.colour, OUTCOME.screen.colour);
  });

  test("spaced armour adds its thickness to the plate behind it", () => {
    const impact = settle([layer(20, 0, { spaced: true }), layer(100, 0)], AP);
    assert.equal(impact.outcome, "through");
    assert.equal(impact.effective, 120);
    assert.equal(impact.odds, 1);
  });

  test("a ricochet on the way in settles the shot, whatever stands behind", () => {
    const impact = settle([layer(100, 75, { spaced: true }), layer(100, 0)], AP);
    assert.equal(impact.outcome, "ricochet");
    assert.equal(impact.odds, null);
  });

  test("the overmatch that counts is the vehicle's plate, not a screen's", () => {
    assert.equal(settle([layer(20, 7, { spaced: true }), layer(200, 0)], AP).outcome, "through");
    assert.equal(settle([layer(20, 0)], AP).outcome, "overmatch");
  });

  test("a module alone is not armour", () => {
    assert.equal(settle([layer(0, 0, { module: true })], AP).outcome, "module");
  });

  test("with no shell asked about there is no verdict", () => {
    const impact = settle([layer(100, 0)], null);
    assert.equal(impact.outcome, null);
    assert.equal(impact.colour, NOT_ARMOUR);
  });
});
