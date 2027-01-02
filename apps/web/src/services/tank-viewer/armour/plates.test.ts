import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { type Collision, armourRange, placedParts, shownParts, withoutTracks } from "./plates";

const part = { positions: [], indices: [], groups: [] };
const collision = (names: string[], extra: Partial<Collision> = {}): Collision => ({
  parts: Object.fromEntries(names.map((n) => [n, part])),
  ...extra,
});

describe("shownParts", () => {
  test("keeps the lowest of each family, whatever number that is", () => {
    // The Object 140 collides through Gun_03 alone: a rule keeping `_01` drew
    // the tank holding nothing.
    assert.deepEqual(shownParts(collision(["Chassis_1", "Hull_1", "Turret_2", "Gun_03"])), [
      "Chassis_1",
      "Gun_03",
      "Hull_1",
      "Turret_2",
    ]);
    assert.deepEqual(shownParts(collision(["Gun_02", "Gun_01"])), ["Gun_01"]);
  });

  test("takes the pieces the vehicle is wearing, family by family", () => {
    const c = collision(["Hull_1", "Gun_01", "Gun_02"]);
    assert.deepEqual(shownParts(c, ["Gun_02"]), ["Gun_02", "Hull_1"]);
  });

  test("ignores a worn piece that has no shell, rather than dropping its family", () => {
    const c = collision(["Hull_1", "Gun_01"]);
    assert.deepEqual(shownParts(c, ["Gun_05"]), ["Gun_01", "Hull_1"]);
  });
});

describe("withoutTracks", () => {
  test("drops the chassis and keeps everything else", () => {
    const c = withoutTracks(collision(["Chassis_1", "Hull_1", "Turret_1"]));
    assert.deepEqual(Object.keys(c.parts).sort(), ["Hull_1", "Turret_1"]);
  });
});

describe("armourRange", () => {
  test("spans the real plates and leaves spaced armour out", () => {
    const c = collision(["Hull_1"], {
      armor: { Hull_1: { armor_1: 40, armor_2: 200, armor_3: 8, gun: 999 } },
      spaced: { Hull_1: ["armor_3"] },
    });
    assert.deepEqual(armourRange(c), [40, 200]);
  });

  test("falls back to a unit span on a vehicle with no armour table", () => {
    assert.deepEqual(armourRange(collision(["Hull_1"])), [0, 1]);
  });
});

describe("placedParts", () => {
  // The Executor as its script declares it: eight wheels wearing four shells.
  const executor = collision(["Chassis", "Hull", "Wheel_L_01", "Wheel_L_02", "Wheel_R_01", "Wheel_R_02"], {
    wheels: [
      { name: "WD_R0", part: "Wheel_R_01", at: [-1.28, 0.572, 1.65] },
      { name: "W_R0", part: "Wheel_R_01", at: [-1.28, 0.572, 0.35] },
      { name: "W_R1", part: "Wheel_R_02", at: [-1.28, 0.572, -1.35] },
      { name: "WD_R1", part: "Wheel_R_02", at: [-1.28, 0.572, -2.65] },
      { name: "WD_L0", part: "Wheel_L_01", at: [1.28, 0.572, 1.65] },
      { name: "W_L0", part: "Wheel_L_01", at: [1.28, 0.572, 0.35] },
      { name: "W_L1", part: "Wheel_L_02", at: [1.28, 0.572, -1.35] },
      { name: "WD_L1", part: "Wheel_L_02", at: [1.28, 0.572, -2.65] },
    ],
  });

  test("draws a shell once per wheel wearing it, at that wheel's axle", () => {
    const wheels = placedParts(executor).filter((p) => p.at);
    assert.equal(wheels.length, 8);
    assert.deepEqual(
      wheels.filter((p) => p.part === "Wheel_R_02").map((p) => p.at),
      [
        [-1.28, 0.572, -1.35],
        [-1.28, 0.572, -2.65],
      ],
    );
  });

  test("keeps the numbered _02 shells, which are wheels rather than upgrades", () => {
    const parts = new Set(placedParts(executor).map((p) => p.part));
    assert.ok(parts.has("Wheel_L_02") && parts.has("Wheel_R_02"));
  });

  test("leaves the other parts where they hang", () => {
    assert.deepEqual(
      placedParts(executor).filter((p) => !p.at).map((p) => p.part),
      ["Chassis", "Hull"],
    );
  });

  test("draws no wheel at all rather than stacking them on the origin", () => {
    // A mirror published before wheels were placed: every shell centred on 0.
    const unplaced = collision(["Hull", "Wheel_L_01", "Wheel_R_01"]);
    assert.deepEqual(placedParts(unplaced), [{ part: "Hull", at: null }]);
  });

  test("skips a wheel whose shell the mirror does not carry", () => {
    const missing = collision(["Hull"], { wheels: [{ name: "W_L0", part: "Wheel_L_01", at: [1, 0, 0] }] });
    assert.deepEqual(placedParts(missing), [{ part: "Hull", at: null }]);
  });
});
