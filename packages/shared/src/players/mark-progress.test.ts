import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  buildPlayerMarkProgress,
  buildTankMarkReach,
  markBar,
  marksClearedBy,
  MarkWindow,
  type MarkThresholds,
  type TankMarkReach,
} from "./mark-progress";
import type { PlayerTankRow } from "./tanks";
import type { TankStats } from "../wot/tank-stats";

const BARS: MarkThresholds = { mark1: 2000, mark2: 2800, mark3: 3500 };

function row(overrides: Partial<PlayerTankRow> & { tankId: number }): PlayerTankRow {
  return {
    slug: null,
    name: `Tank ${overrides.tankId}`,
    tag: "tag",
    tier: 10,
    type: "heavyTank",
    isPremium: false,
    mom: null,
    moe: null,
    markReach: null,
    battles: 100,
    ...overrides,
  } as PlayerTankRow;
}

function stats(tankId: number, battles: number, combinedPerBattle: number): TankStats {
  return {
    tank_id: tankId,
    mark_of_mastery: null,
    all: {
      battles,
      damage_dealt: combinedPerBattle * battles,
      radio_assisted_damage: 0,
      track_assisted_damage: 0,
    },
  } as TankStats;
}

function reach(combined: number): TankMarkReach {
  return { ...BARS, combined, battles: 100, window: MarkWindow.Lifetime };
}

describe("marksClearedBy and markBar", () => {
  test("clears a mark from its bar exactly", () => {
    assert.equal(marksClearedBy(1999, BARS), 0);
    assert.equal(marksClearedBy(2000, BARS), 1);
    assert.equal(marksClearedBy(2800, BARS), 2);
    assert.equal(marksClearedBy(3500, BARS), 3);
  });

  test("names each mark's bar and treats anything past three as the third", () => {
    assert.equal(markBar(BARS, 1), 2000);
    assert.equal(markBar(BARS, 2), 2800);
    assert.equal(markBar(BARS, 3), 3500);
    assert.equal(markBar(BARS, 4), 3500);
  });
});

describe("buildPlayerMarkProgress", () => {
  test("ignores marks below tier V, where a value is a battle count", () => {
    const progress = buildPlayerMarkProgress([
      row({ tankId: 1, tier: 1, moe: 3 }),
      row({ tankId: 2, tier: 4, moe: 2 }),
      row({ tankId: 3, tier: 5, moe: 1 }),
    ]);
    assert.deepEqual(progress.marks.total, { mark1: 1, mark2: 0, mark3: 0 });
    assert.equal(progress.marks.known, 1);
    assert.deepEqual(progress.marks.byTier, [
      { tier: 5, none: 0, mark1: 1, mark2: 0, mark3: 0, total: 1 },
    ]);
    // The low tiers are still in the garage, only their marks are refused.
    assert.equal(progress.garage, 3);
  });

  test("still counts mastery badges on low tiers, which come from the API", () => {
    const progress = buildPlayerMarkProgress([row({ tankId: 1, tier: 2, mom: 4, moe: 3 })]);
    assert.deepEqual(progress.mastery.total, { class3: 0, class2: 0, class1: 0, ace: 1 });
    assert.equal(progress.mastery.byTier[0].tier, 2);
  });

  test("leaves out vehicles without a tier and marks it has not read", () => {
    const progress = buildPlayerMarkProgress([
      row({ tankId: 1, tier: null, moe: 3 }),
      row({ tankId: 2, tier: 8, moe: null }),
      row({ tankId: 3, tier: 8, moe: 7 }),
    ]);
    assert.equal(progress.garage, 2);
    assert.equal(progress.marks.known, 0);
    assert.deepEqual(progress.marks.byTier, []);
  });

  test("sorts the tier rows highest first", () => {
    const progress = buildPlayerMarkProgress([
      row({ tankId: 1, tier: 6, moe: 0 }),
      row({ tankId: 2, tier: 10, moe: 3 }),
      row({ tankId: 3, tier: 8, moe: 0 }),
    ]);
    assert.deepEqual(progress.marks.byTier.map((r) => r.tier), [10, 8, 6]);
  });

  test("lists a gun playing above its marks, widest gap first", () => {
    const progress = buildPlayerMarkProgress([
      row({ tankId: 1, moe: 0, markReach: reach(2100) }),
      row({ tankId: 2, moe: 0, markReach: reach(3600) }),
      row({ tankId: 3, moe: 2, markReach: reach(2900) }),
      row({ tankId: 4, moe: 3, markReach: reach(4000) }),
    ]);
    assert.deepEqual(
      progress.reach.map((e) => [e.tankId, e.marks, e.playingAt]),
      [
        [2, 0, 3],
        [1, 0, 1],
      ],
    );
    assert.equal(progress.reach[0].threshold, 3500);
    assert.equal(progress.reach[0].ratio, 3600 / 2000);
  });
});

describe("buildTankMarkReach", () => {
  const thresholds = new Map([
    [1, BARS],
    [2, BARS],
    [3, BARS],
    [4, { mark1: 3000, mark2: 2800, mark3: 3500 }],
  ]);

  test("gives no reach below tier V, under 25 battles, or with bars out of order", () => {
    const vehicles = [
      row({ tankId: 1, tier: 4 }),
      row({ tankId: 2, tier: 10, battles: 24 }),
      row({ tankId: 3, tier: 5 }),
      row({ tankId: 4, tier: 10 }),
    ];
    const tanks = [stats(1, 100, 3000), stats(2, 24, 3000), stats(3, 100, 3000), stats(4, 100, 3000)];
    const out = buildTankMarkReach(vehicles, tanks, null, thresholds);
    assert.deepEqual([...out.keys()], [3]);
    assert.deepEqual(out.get(3), {
      ...BARS,
      combined: 3000,
      battles: 100,
      window: MarkWindow.Lifetime,
    });
  });

  test("prefers the last 30 days once they hold 20 battles", () => {
    const vehicles = [row({ tankId: 1 }), row({ tankId: 2 })];
    const lifetime = [stats(1, 500, 2000), stats(2, 500, 2000)];
    const recent = [stats(1, 20, 3000), stats(2, 19, 3000)];
    const out = buildTankMarkReach(vehicles, lifetime, recent, thresholds);
    assert.equal(out.get(1)?.window, MarkWindow.Recent);
    assert.equal(out.get(1)?.combined, 3000);
    assert.equal(out.get(2)?.window, MarkWindow.Lifetime);
    assert.equal(out.get(2)?.combined, 2000);
  });
});
