import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  buildWN8Fallback,
  computeWN7,
  computeWN8,
  computeWNX,
  RatingColor,
  wn7Color,
  wn8Color,
  wnxColor,
  type WN8Expected,
  type WNXExpected,
} from "./ratings";
import type { TankStats } from "./tank-stats";
import type { VehicleMeta } from "./tanks/meta";

const LADDER = [
  RatingColor.VeryBad,
  RatingColor.Bad,
  RatingColor.BelowAvg,
  RatingColor.Average,
  RatingColor.Good,
  RatingColor.VeryGood,
  RatingColor.Super,
  RatingColor.Excellent,
  RatingColor.Top,
];

function assertLadder(
  colorOf: (value: number) => RatingColor,
  thresholds: number[],
): void {
  assert.equal(colorOf(thresholds[0] - 1), LADDER[0]);
  thresholds.forEach((threshold, i) => {
    assert.equal(colorOf(threshold - 0.001), LADDER[i], `just below ${threshold}`);
    assert.equal(colorOf(threshold), LADDER[i + 1], `exactly at ${threshold}`);
  });
}

function tank(
  tankId: number,
  all: Partial<TankStats["all"]> & { battles: number },
): TankStats {
  return {
    tank_id: tankId,
    mark_of_mastery: null,
    all: {
      wins: 0,
      frags: 0,
      damage_dealt: 0,
      spotted: 0,
      dropped_capture_points: 0,
      radio_assisted_damage: 0,
      track_assisted_damage: 0,
      ...all,
    },
  } as TankStats;
}

function meta(tier: number, type: string): VehicleMeta {
  return { tier, type } as VehicleMeta;
}

describe("rating colours", () => {
  test("wn7Color moves up one band exactly at each threshold", () => {
    assertLadder(wn7Color, [500, 700, 900, 1100, 1350, 1550, 1850, 2050]);
  });

  test("wn8Color moves up one band exactly at each threshold", () => {
    assertLadder(wn8Color, [300, 600, 900, 1250, 1600, 1900, 2350, 2900]);
  });

  test("wnxColor moves up one band exactly at each threshold", () => {
    assertLadder(wnxColor, [200, 400, 800, 1200, 1600, 1800, 2200, 2800]);
  });

  test("a negative rating is painted with the lowest band", () => {
    assert.equal(wn7Color(-316), RatingColor.VeryBad);
    assert.equal(wn8Color(-1), RatingColor.VeryBad);
    assert.equal(wnxColor(-1), RatingColor.VeryBad);
  });
});

describe("computeWN7", () => {
  const base = {
    battles: 10_000,
    wins: 5_000,
    frags: 10_000,
    damageDealt: 20_000_000,
    spotted: 10_000,
    droppedCapturePoints: 10_000,
  };

  test("is null without an average tier or without battles", () => {
    assert.equal(computeWN7(base, null), null);
    assert.equal(computeWN7({ ...base, battles: 0 }, 10), null);
  });

  test("matches the published formula term by term for a tier X average", () => {
    // frags 1, damage 2000, spots 1, defence 1, 50% wins at tier 10, where the
    // low tier penalty is zero because min(tier, 5) is 5.
    const frags = 1240 - 1040 / 6 ** 0.164;
    const damage = (2000 * 530) / (184 * Math.exp(2.4) + 130);
    const spots = 125;
    const defence = 100;
    const wins = (185 / (0.17 + Math.exp(-15 * 0.134)) - 500) * 0.45;
    const expected = frags + damage + spots + defence + wins;
    const actual = computeWN7(base, 10);
    assert.ok(actual !== null);
    assert.ok(Math.abs(actual - expected) < 1e-9);
    assert.ok(Math.abs(actual - 1229.79) < 0.01);
  });

  test("caps the defence term at 2.2 points per battle", () => {
    const capped = computeWN7({ ...base, droppedCapturePoints: 22_000 }, 10);
    const beyond = computeWN7({ ...base, droppedCapturePoints: 90_000 }, 10);
    assert.equal(capped, beyond);
  });
});

describe("computeWN8", () => {
  const expected = new Map<number, WN8Expected>([
    [1, { expDamage: 2000, expSpot: 1, expFrag: 1, expDef: 1, expWinRate: 50 }],
  ]);

  test("scores 1565 for a player exactly on the expected values", () => {
    // Every ratio is 1, so every clamped ratio is 1 and the rating is the sum
    // of the five weights: 980 + 210 + 155 + 75 + 145.
    const t = tank(1, {
      battles: 100,
      wins: 50,
      frags: 100,
      damage_dealt: 200_000,
      spotted: 100,
      dropped_capture_points: 100,
    });
    const wn8 = computeWN8([t], expected, {}, new Map());
    assert.ok(wn8 !== null);
    assert.ok(Math.abs(wn8 - 1565) < 1e-9);
  });

  test("scores zero for a player doing nothing at all", () => {
    const t = tank(1, { battles: 100 });
    assert.equal(computeWN8([t], expected, {}, new Map()), 0);
  });

  test("is null when no tank has expected values or battles", () => {
    assert.equal(computeWN8([], expected, {}, new Map()), null);
    assert.equal(computeWN8([tank(1, { battles: 0 })], expected, {}, new Map()), null);
    assert.equal(computeWN8([tank(99, { battles: 10 })], expected, {}, new Map()), null);
  });

  test("falls back to the tier and type mean for a tank missing from the dataset", () => {
    const encyclopedia = {
      "1": meta(10, "heavyTank"),
      "2": meta(10, "heavyTank"),
      "3": meta(10, "heavyTank"),
    };
    const dataset = new Map<number, WN8Expected>([
      [1, { expDamage: 1000, expSpot: 1, expFrag: 1, expDef: 1, expWinRate: 48 }],
      [2, { expDamage: 3000, expSpot: 1, expFrag: 1, expDef: 1, expWinRate: 52 }],
    ]);
    const fallback = buildWN8Fallback(dataset, encyclopedia);
    assert.deepEqual(fallback.get("10-heavyTank"), {
      expDamage: 2000,
      expSpot: 1,
      expFrag: 1,
      expDef: 1,
      expWinRate: 50,
    });

    const unknown = tank(3, {
      battles: 100,
      wins: 50,
      frags: 100,
      damage_dealt: 200_000,
      spotted: 100,
      dropped_capture_points: 100,
    });
    const wn8 = computeWN8([unknown], dataset, encyclopedia, fallback);
    assert.ok(wn8 !== null);
    assert.ok(Math.abs(wn8 - 1565) < 1e-9);
  });
});

describe("computeWNX", () => {
  const expected = new Map<number, WNXExpected>([
    [1, { damage: 2000, frags: 1, spots: 1, assist: 600 }],
  ]);

  test("rates a player exactly on the expected values from the formula", () => {
    // rDmgC is min(0.78, 1) = 0.78, frags clamp at 1, spots at 0.78 + 0.2.
    const raw = 750 * 0.78 + 200 * 1 + 50 * 0.98;
    const wnx = computeWNX(
      [
        tank(1, {
          battles: 100,
          damage_dealt: 200_000,
          frags: 100,
          spotted: 100,
          radio_assisted_damage: 40_000,
          track_assisted_damage: 20_000,
        }),
      ],
      expected,
    );
    assert.ok(wnx !== null);
    assert.ok(Math.abs(wnx - raw * (raw / 1000) ** 0.45 * 1.65) < 1e-9);
    assert.ok(Math.abs(wnx - 1268.16) < 0.01);
  });

  test("is null without a tank it has expected values for", () => {
    assert.equal(computeWNX([tank(2, { battles: 10 })], expected), null);
    assert.equal(computeWNX([tank(1, { battles: 0 })], expected), null);
  });

  test("never goes negative for a player far below expectations", () => {
    const wnx = computeWNX([tank(1, { battles: 100, damage_dealt: 1000 })], expected);
    assert.equal(wnx, 0);
  });
});
