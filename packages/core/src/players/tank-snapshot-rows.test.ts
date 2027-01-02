import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { tankSnapshotRows } from "./tank-snapshot-rows";
import type { TankStats } from "@unicum.gg/core/wargaming/wot/tanks";

// A vehicle as Wargaming reports it, trimmed to what the row builder reads.
function vehicle(tankId: number, battles: number): TankStats {
  return {
    tank_id: tankId,
    mark_of_mastery: null,
    all: {
      battles,
      wins: 0,
      damage_dealt: 0,
      spotted: 0,
      frags: 0,
      dropped_capture_points: 0,
      radio_assisted_damage: 0,
      track_assisted_damage: 0,
      xp: 0,
    },
  } as unknown as TankStats;
}

describe("tankSnapshotRows", () => {
  test("orders by tank id, which is the primary key's order", () => {
    // Wargaming returns a garage in no particular order, and every hot read of
    // this table walks `(player_id, tank_id, battles)`. Inserted unsorted, a
    // batch lands physically scrambled against the way it is read, for good:
    // measured at 31 pages read against 14 when sorted.
    const rows = tankSnapshotRows(7, [
      vehicle(9000, 10),
      vehicle(17, 10),
      vehicle(4500, 10),
      vehicle(1, 10),
    ]);

    assert.deepEqual(
      rows.map((r) => r.tankId),
      [1, 17, 4500, 9000],
      "the rows left in Wargaming's order, so the batch will be written scrambled against the index every read of it uses",
    );
  });

  test("keeps every played vehicle and drops the never-played ones", () => {
    // A vehicle with no battle has nothing to snapshot: Wargaming reports the
    // whole garage, verified or not.
    const rows = tankSnapshotRows(7, [
      vehicle(30, 0),
      vehicle(20, 5),
      vehicle(10, 0),
      vehicle(40, 1),
    ]);

    assert.deepEqual(
      rows.map((r) => r.tankId),
      [20, 40],
      "a vehicle with no battles was kept, or a played one dropped",
    );
  });

  test("carries the player onto every row", () => {
    const rows = tankSnapshotRows(1234, [vehicle(2, 3), vehicle(1, 3)]);
    assert.deepEqual(
      rows.map((r) => r.playerId),
      [1234, 1234],
    );
  });

  test("an empty garage writes nothing", () => {
    assert.deepEqual(tankSnapshotRows(7, []), []);
    assert.deepEqual(tankSnapshotRows(7, [vehicle(1, 0)]), []);
  });

  test("the sort is numeric, not lexicographic", () => {
    // `[9, 10, 100].sort()` is `[10, 100, 9]` with the default comparator, which
    // would scatter the batch exactly as leaving it unsorted does.
    const rows = tankSnapshotRows(7, [
      vehicle(100, 1),
      vehicle(9, 1),
      vehicle(10, 1),
      vehicle(1000, 1),
      vehicle(90, 1),
    ]);
    assert.deepEqual(
      rows.map((r) => r.tankId),
      [9, 10, 90, 100, 1000],
    );
  });
});
