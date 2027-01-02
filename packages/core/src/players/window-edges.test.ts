import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { TopPlayersPeriod } from "../wargaming/wot/players/top/period";
import { RECENT_WINDOWS, openWindows, windowCutoff } from "./window-edges";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const now = Date.UTC(2027, 0, 2, 12);
const ago = (ms: number) => new Date(now - ms);

describe("windowCutoff", () => {
  test("opens each window its own length before now", () => {
    assert.equal(windowCutoff(TopPlayersPeriod.Day, now).getTime(), now - DAY);
    assert.equal(windowCutoff(TopPlayersPeriod.Week, now).getTime(), now - 7 * DAY);
    assert.equal(windowCutoff(TopPlayersPeriod.Month, now).getTime(), now - 30 * DAY);
  });

  test("the three recent windows, never the lifetime one", () => {
    assert.deepEqual(RECENT_WINDOWS, [
      TopPlayersPeriod.Day,
      TopPlayersPeriod.Week,
      TopPlayersPeriod.Month,
    ]);
  });
});

// The bug this pins (2026-12-23): an account idle for ten days still showed
// 24-hour figures, because a vehicle snapshot stamped after its last player
// snapshot made the diff read old battles as recent. Wargaming's last battle
// time settles it without asking the snapshots.
describe("openWindows", () => {
  test("an account that played an hour ago can have fought in every window", () => {
    assert.deepEqual(openWindows(ago(HOUR), now), RECENT_WINDOWS);
  });

  test("an account idle for ten days fought in the 30-day window only", () => {
    assert.deepEqual(openWindows(ago(10 * DAY), now), [TopPlayersPeriod.Month]);
  });

  test("an account idle for three days keeps the week and the month", () => {
    assert.deepEqual(openWindows(ago(3 * DAY), now), [
      TopPlayersPeriod.Week,
      TopPlayersPeriod.Month,
    ]);
  });

  test("an account idle past 30 days fought in none of them", () => {
    assert.deepEqual(openWindows(ago(31 * DAY), now), []);
  });

  test("a last battle exactly on the cutoff is inside the window", () => {
    assert.deepEqual(openWindows(ago(30 * DAY), now), [TopPlayersPeriod.Month]);
    assert.deepEqual(openWindows(ago(30 * DAY + 1), now), []);
  });

  test("with no known last battle, every window stays open for the snapshots to decide", () => {
    assert.deepEqual(openWindows(null, now), RECENT_WINDOWS);
  });
});
