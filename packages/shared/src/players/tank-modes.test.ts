import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  availableTankModes,
  deriveRandomBlock,
  randomBattlesLeft,
  tankModeBlockOf,
  tankModeBlocks,
  type TankModeSubject,
} from "./tank-modes";
import { TankBattleMode } from "../wot/tank-modes";
import type { TankModeRow } from "../db/schema/tank-modes";
import type { TankRecordBlock } from "./tank-detail";

const NO_SCORES = { maxXp: null, maxFrags: null };

function row(mode: string, battles: number, over: Partial<TankModeRow> = {}): TankModeRow {
  return {
    playerId: 1,
    tankId: 1,
    mode,
    updatedAt: new Date("2027-01-01T00:00:00Z"),
    battles,
    wins: Math.floor(battles / 2),
    losses: 0,
    draws: 0,
    survivedBattles: 0,
    frags: battles,
    damageDealt: battles * 100,
    damageReceived: 0,
    spotted: 0,
    capturePoints: 0,
    droppedCapturePoints: 0,
    xp: battles * 10,
    hits: 0,
    shots: 0,
    radioAssistedDamage: 0,
    trackAssistedDamage: 0,
    stunNumber: 0,
    stunAssistedDamage: 0,
    piercings: null,
    damageBlocked: null,
    tankingFactor: null,
    maxDamage: null,
    maxXp: null,
    maxFrags: null,
    ...over,
  };
}

function overall(over: Partial<TankRecordBlock> = {}): TankRecordBlock {
  return {
    battles: 0,
    wins: 0,
    damage_dealt: 0,
    spotted: 0,
    frags: 0,
    dropped_capture_points: 0,
    radio_assisted_damage: 0,
    track_assisted_damage: 0,
    xp: 0,
    ...over,
  };
}

/**
 * The garage's six shapes, which is every branch the availability count has:
 * Random alone, Random sharing `all` with an older ladder, `all` entirely
 * absorbed by those ladders, a vehicle with no snapshot at all, a mode
 * Wargaming's token list does not name, and a vehicle nobody played.
 */
const GARAGE: { name: string; tank: TankModeSubject; rows: TankModeRow[] }[] = [
  {
    name: "random only",
    tank: { tank_id: 1, all: overall({ battles: 100, wins: 55 }) },
    rows: [],
  },
  {
    name: "random beside an absorbed ladder",
    tank: { tank_id: 2, all: overall({ battles: 100, wins: 55 }) },
    rows: [row(TankBattleMode.Clan, 40)],
  },
  {
    name: "all taken by the ladders, no random left",
    tank: { tank_id: 3, all: overall({ battles: 40, wins: 20 }) },
    rows: [row(TankBattleMode.Clan, 25), row(TankBattleMode.Company, 15)],
  },
  {
    name: "mode-only vehicle, no snapshot",
    tank: { tank_id: 4, all: overall() },
    rows: [row(TankBattleMode.Skirmish, 12)],
  },
  {
    name: "a mode we cannot name",
    tank: { tank_id: 5, all: overall({ battles: 10 }) },
    rows: [row("some_mode_wg_added", 5), row(TankBattleMode.Advances, 3)],
  },
  { name: "never played", tank: { tank_id: 6, all: overall() }, rows: [] },
];

const rowsByTank = new Map(GARAGE.map((g) => [g.tank.tank_id, g.rows]));
const tanks = GARAGE.map((g) => g.tank);

/** The modes a vehicle holds, read off the derivation that builds the records. */
function modesFromBlocks(g: (typeof GARAGE)[number]): TankBattleMode[] {
  return tankModeBlocks(g.tank.all, NO_SCORES, g.rows).map((b) => b.mode);
}

describe("availableTankModes", () => {
  test("counts exactly the modes the record derivation produces", () => {
    const expected = new Map<TankBattleMode, number>();
    for (const g of GARAGE) {
      for (const mode of modesFromBlocks(g)) {
        expected.set(mode, (expected.get(mode) ?? 0) + 1);
      }
    }
    const got = new Map(
      availableTankModes(tanks, rowsByTank).map((a) => [a.mode, a.tanks]),
    );
    assert.deepEqual(got, expected);
  });

  test("lists every mode the garage holds and nothing else", () => {
    const got = availableTankModes(tanks, rowsByTank).map((a) => a.mode);
    assert.deepEqual(got, [
      TankBattleMode.Random,
      TankBattleMode.Clan,
      TankBattleMode.Company,
      TankBattleMode.Skirmish,
      TankBattleMode.Advances,
    ]);
  });

  test("counts the three vehicles with a random record, not all six", () => {
    const random = availableTankModes(tanks, rowsByTank).find(
      (a) => a.mode === TankBattleMode.Random,
    );
    assert.equal(random?.tanks, 3);
  });

  test("carries each mode's retired and multi-vehicle flags", () => {
    const fallout = availableTankModes(
      [{ tank_id: 7, all: overall({ battles: 5 }) }],
      new Map([[7, [row(TankBattleMode.Fallout, 5), row(TankBattleMode.TeamBattles, 2)]]]),
    );
    const team = fallout.find((a) => a.mode === TankBattleMode.TeamBattles);
    const rampage = fallout.find((a) => a.mode === TankBattleMode.Fallout);
    assert.equal(team?.retired, true);
    assert.equal(rampage?.multiVehicle, true);
    assert.equal(team?.multiVehicle, false);
  });

  test("a vehicle with no rows at all is counted for random alone", () => {
    const got = availableTankModes(
      [{ tank_id: 8, all: overall({ battles: 3 }) }],
      new Map(),
    );
    assert.deepEqual(
      got.map((a) => a.mode),
      [TankBattleMode.Random],
    );
  });

  /**
   * The whole point of the change: the count reads a verdict, never a record.
   * `battles` is all `randomBattlesLeft` looks at, so anything else being read
   * means a block was derived, which is the 15.8ms this replaced.
   */
  test("derives no block to count the modes", () => {
    let readsBeyondBattles = 0;
    const probe = {
      battles: 100,
      get wins() {
        readsBeyondBattles += 1;
        return 55;
      },
      get damage_dealt() {
        readsBeyondBattles += 1;
        return 10_000;
      },
      spotted: 0,
      frags: 0,
      dropped_capture_points: 0,
      radio_assisted_damage: 0,
      track_assisted_damage: 0,
      xp: 0,
    } as TankRecordBlock;

    availableTankModes(
      [{ tank_id: 9, all: probe }],
      new Map([[9, [row(TankBattleMode.Clan, 10)]]]),
    );
    assert.equal(readsBeyondBattles, 0);

    // The same probe through the derivation, so the counter is known to work.
    deriveRandomBlock(probe, NO_SCORES, new Map());
    assert.ok(readsBeyondBattles > 0);
  });
});

describe("tankModeBlockOf", () => {
  test("answers each mode with the block the full derivation builds", () => {
    for (const g of GARAGE) {
      const full = new Map(
        tankModeBlocks(g.tank.all, NO_SCORES, g.rows).map((b) => [b.mode, b.stats]),
      );
      for (const mode of Object.values(TankBattleMode)) {
        assert.deepEqual(
          tankModeBlockOf(g.tank.all, NO_SCORES, g.rows, mode),
          full.get(mode) ?? null,
          `${g.name} / ${mode}`,
        );
      }
    }
  });

  test("answers null for a mode the vehicle was never taken into", () => {
    const g = GARAGE[3];
    assert.equal(
      tankModeBlockOf(g.tank.all, NO_SCORES, g.rows, TankBattleMode.GlobalMap),
      null,
    );
  });
});

describe("randomBattlesLeft", () => {
  test("subtracts the ladders that are part of the overall block", () => {
    const byMode = new Map([
      [TankBattleMode.Clan, row(TankBattleMode.Clan, 25)],
      [TankBattleMode.Company, row(TankBattleMode.Company, 15)],
      // Not part of `all`, so it must not be taken off.
      [TankBattleMode.Skirmish, row(TankBattleMode.Skirmish, 50)],
    ]);
    assert.equal(randomBattlesLeft(overall({ battles: 100 }), byMode), 60);
  });

  test("never answers below zero when the identity stops holding upstream", () => {
    const byMode = new Map([[TankBattleMode.Clan, row(TankBattleMode.Clan, 500)]]);
    assert.equal(randomBattlesLeft(overall({ battles: 100 }), byMode), 0);
  });

  test("is the verdict the derivation itself uses", () => {
    const all = overall({ battles: 40, wins: 20 });
    const byMode = new Map([[TankBattleMode.Clan, row(TankBattleMode.Clan, 40)]]);
    assert.equal(randomBattlesLeft(all, byMode), 0);
    assert.equal(deriveRandomBlock(all, NO_SCORES, byMode), null);
  });
});
