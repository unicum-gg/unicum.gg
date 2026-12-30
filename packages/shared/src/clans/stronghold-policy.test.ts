import { afterEach, beforeEach, describe, mock, test } from "node:test";
import assert from "node:assert/strict";
import type { ClanStrongholdData, StrongholdModeStats } from "@unicum.gg/wargaming";
import {
  STRONGHOLD_CADENCE_MS,
  StrongholdActivityBucket,
  strongholdBucketFor,
  strongholdDueAt,
  strongholdDueAtFor,
} from "./stronghold-policy";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const NOW = Date.UTC(2026, 11, 1, 6);

function stats(battles: number, battles28d: number): StrongholdModeStats {
  return { battles, wins: 0, battles28d };
}

function fort(overrides: Partial<ClanStrongholdData> = {}): ClanStrongholdData {
  return { t6: null, t8: null, t10: null, leaderboard: [], ...overrides };
}

describe("STRONGHOLD_CADENCE_MS", () => {
  test("samples an active clan every six hours and a clan without a fort monthly", () => {
    assert.deepEqual(STRONGHOLD_CADENCE_MS, {
      [StrongholdActivityBucket.Active]: 6 * HOUR_MS,
      [StrongholdActivityBucket.Dormant]: 3 * DAY_MS,
      [StrongholdActivityBucket.Empty]: 14 * DAY_MS,
      [StrongholdActivityBucket.None]: 30 * DAY_MS,
    });
  });
});

describe("strongholdBucketFor", () => {
  test("reads the host's 404 as a clan with no Stronghold", () => {
    assert.equal(strongholdBucketFor(null), StrongholdActivityBucket.None);
  });

  test("reads a fort never fought in as empty", () => {
    assert.equal(strongholdBucketFor(fort()), StrongholdActivityBucket.Empty);
    assert.equal(
      strongholdBucketFor(fort({ t10: { elo: 1000, skirmish: null, advances: null } })),
      StrongholdActivityBucket.Empty,
    );
  });

  test("reads a history with nothing in the last 28 days as dormant", () => {
    const data = fort({ t8: { elo: 900, skirmish: stats(120, 0) } });
    assert.equal(strongholdBucketFor(data), StrongholdActivityBucket.Dormant);
  });

  test("reads any recent battle in any mode as active", () => {
    assert.equal(
      strongholdBucketFor(fort({ t6: { elo: 800, skirmish: stats(10, 2) } })),
      StrongholdActivityBucket.Active,
    );
    assert.equal(
      strongholdBucketFor(
        fort({ t10: { elo: 1200, skirmish: stats(500, 0), advances: stats(40, 3) } }),
      ),
      StrongholdActivityBucket.Active,
    );
  });

  test("counts tier XI skirmishes, which arrive apart from the host's record", () => {
    assert.equal(
      strongholdBucketFor(fort(), stats(5, 1)),
      StrongholdActivityBucket.Active,
    );
    assert.equal(
      strongholdBucketFor(fort(), stats(5, 0)),
      StrongholdActivityBucket.Dormant,
    );
  });
});

describe("strongholdDueAt", () => {
  beforeEach(() => {
    mock.timers.enable({ apis: ["Date"], now: NOW });
  });
  afterEach(() => {
    mock.timers.reset();
  });

  test("adds the bucket's cadence to now", () => {
    assert.equal(
      strongholdDueAt(StrongholdActivityBucket.Active).getTime(),
      NOW + 6 * HOUR_MS,
    );
    assert.equal(
      strongholdDueAt(StrongholdActivityBucket.None).getTime(),
      NOW + 30 * DAY_MS,
    );
  });

  test("schedules a fetched record by the bucket it falls in", () => {
    assert.equal(strongholdDueAtFor(null).getTime(), NOW + 30 * DAY_MS);
    assert.equal(
      strongholdDueAtFor(fort({ t8: { elo: 900, skirmish: stats(120, 0) } })).getTime(),
      NOW + 3 * DAY_MS,
    );
  });
});
