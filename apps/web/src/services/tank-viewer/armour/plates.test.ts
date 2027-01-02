import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { type Collision, armourRange, shownParts, withoutTracks } from "./plates";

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
