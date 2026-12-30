import { afterEach, beforeEach, describe, mock, test } from "node:test";
import assert from "node:assert/strict";
import { sql } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { Region } from "@unicum.gg/wargaming";
import {
  ActivityBucket,
  computeDueAt,
  dueAtSql,
  formatCadence,
  refreshCadenceMs,
  refreshCutoffSql,
} from "./refresh-policy";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const NOW = Date.UTC(2026, 11, 23, 12);

const dialect = new PgDialect();
const lastBattle = sql.raw(`"last_battle_at"`);

const DEFAULT_CADENCE = {
  [ActivityBucket.Unfetched]: 0,
  [ActivityBucket.Hidden]: 30 * DAY_MS,
  [ActivityBucket.Active24h]: 6 * HOUR_MS,
  [ActivityBucket.Active7d]: 24 * HOUR_MS,
  [ActivityBucket.Recent30d]: 3 * DAY_MS,
  [ActivityBucket.Recent90d]: 7 * DAY_MS,
  [ActivityBucket.Dormant1y]: 30 * DAY_MS,
  [ActivityBucket.Inactive]: 90 * DAY_MS,
};

const CN_CADENCE = {
  [ActivityBucket.Unfetched]: 0,
  [ActivityBucket.Hidden]: 30 * DAY_MS,
  [ActivityBucket.Active24h]: 21 * DAY_MS,
  [ActivityBucket.Active7d]: 45 * DAY_MS,
  [ActivityBucket.Recent30d]: 90 * DAY_MS,
  [ActivityBucket.Recent90d]: 120 * DAY_MS,
  [ActivityBucket.Dormant1y]: 240 * DAY_MS,
  [ActivityBucket.Inactive]: 365 * DAY_MS,
};

describe("refreshCadenceMs", () => {
  test("reads the realms we hold a key for at the default cadences", () => {
    for (const region of [Region.EU, Region.NA, Region.ASIA]) {
      assert.deepEqual(refreshCadenceMs(region), DEFAULT_CADENCE);
    }
  });

  test("reads China at its own fortnight-to-yearly cadences", () => {
    assert.deepEqual(refreshCadenceMs(Region.CN), CN_CADENCE);
  });

  test("keeps an unfetched account always due on every realm", () => {
    for (const region of Object.values(Region)) {
      assert.equal(refreshCadenceMs(region)[ActivityBucket.Unfetched], 0);
    }
  });
});

describe("formatCadence", () => {
  test("says ASAP for zero, hours under a day and days from there", () => {
    assert.equal(formatCadence(0), "ASAP");
    assert.equal(formatCadence(6 * HOUR_MS), "6h");
    assert.equal(formatCadence(DAY_MS), "1d");
    assert.equal(formatCadence(21 * DAY_MS), "21d");
  });
});

describe("computeDueAt", () => {
  beforeEach(() => {
    mock.timers.enable({ apis: ["Date"], now: NOW });
  });
  afterEach(() => {
    mock.timers.reset();
  });

  const ago = (ms: number) => new Date(NOW - ms);

  test("makes an account never fetched due at the epoch", () => {
    assert.equal(computeDueAt(Region.EU, null).getTime(), 0);
    assert.equal(computeDueAt(Region.CN, null).getTime(), 0);
  });

  test("schedules a European account by how recently it played", () => {
    assert.equal(computeDueAt(Region.EU, ago(HOUR_MS)).getTime(), NOW + 6 * HOUR_MS);
    assert.equal(computeDueAt(Region.EU, ago(2 * DAY_MS)).getTime(), NOW + DAY_MS);
    assert.equal(computeDueAt(Region.EU, ago(10 * DAY_MS)).getTime(), NOW + 3 * DAY_MS);
    assert.equal(computeDueAt(Region.EU, ago(60 * DAY_MS)).getTime(), NOW + 7 * DAY_MS);
    assert.equal(computeDueAt(Region.EU, ago(200 * DAY_MS)).getTime(), NOW + 30 * DAY_MS);
    assert.equal(computeDueAt(Region.EU, ago(800 * DAY_MS)).getTime(), NOW + 90 * DAY_MS);
  });

  test("schedules a Chinese account at China's cadences", () => {
    assert.equal(computeDueAt(Region.CN, ago(HOUR_MS)).getTime(), NOW + 21 * DAY_MS);
    assert.equal(computeDueAt(Region.CN, ago(2 * DAY_MS)).getTime(), NOW + 45 * DAY_MS);
    assert.equal(computeDueAt(Region.CN, ago(800 * DAY_MS)).getTime(), NOW + 365 * DAY_MS);
  });

  test("moves an account exactly a day idle out of the 24h bucket", () => {
    assert.equal(computeDueAt(Region.EU, ago(DAY_MS)).getTime(), NOW + DAY_MS);
  });
});

describe("dueAtSql", () => {
  test("generates each threshold followed by the realm's cadence, in seconds", () => {
    const eu = dialect.sqlToQuery(dueAtSql(Region.EU, lastBattle));
    assert.deepEqual(eu.params, [
      86_400, 21_600,
      604_800, 86_400,
      2_592_000, 259_200,
      7_776_000, 604_800,
      31_536_000, 2_592_000,
      7_776_000,
    ]);
    const cn = dialect.sqlToQuery(dueAtSql(Region.CN, lastBattle));
    assert.deepEqual(cn.params, [
      86_400, 1_814_400,
      604_800, 3_888_000,
      2_592_000, 7_776_000,
      7_776_000, 10_368_000,
      31_536_000, 20_736_000,
      31_536_000,
    ]);
  });

  test("puts an account never fetched at the epoch", () => {
    const query = dialect.sqlToQuery(dueAtSql(Region.EU, lastBattle));
    assert.match(query.sql, /WHEN "last_battle_at" IS NULL THEN 'epoch'::timestamptz/);
  });
});

describe("refreshCutoffSql", () => {
  test("keeps an account never fetched perpetually due", () => {
    const query = dialect.sqlToQuery(refreshCutoffSql(Region.CN, lastBattle));
    assert.match(query.sql, /WHEN "last_battle_at" IS NULL THEN NOW\(\) \+ INTERVAL '1 day'/);
  });

  test("reads the same cadences as the due date", () => {
    for (const region of [Region.EU, Region.CN]) {
      assert.deepEqual(
        dialect.sqlToQuery(refreshCutoffSql(region, lastBattle)).params,
        dialect.sqlToQuery(dueAtSql(region, lastBattle)).params,
      );
    }
  });
});
