import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  garagesByAccount,
  type RawTanksBoardRow,
  toTanksBoardRow,
} from "./tanks-board-rows";

// What postgres.js hands back for one board row: a bigint id as a string,
// a 30-day rating as a numeric string, dates as strings.
const raw: RawTanksBoardRow = {
  account_id: "500123456",
  nickname: "Someone",
  clan_tag: "TAG",
  clan_color: "#fff",
  battles: 42000,
  wn7: 1500,
  wn8: 2100,
  wnx: 1900,
  pr: 8000,
  wtr: 9000,
  wn7_30d: "1600.5" as unknown as number,
  wn8_30d: null,
  wnx_30d: null,
  battles_30d: null,
  tanks: 812,
  tanks_by_tier: [10, 40],
  measured_at: "2026-12-30T21:00:00Z",
  languages: null,
};

describe("toTanksBoardRow", () => {
  test("normalises what Postgres hands back", () => {
    const row = toTanksBoardRow(raw, new Map());
    assert.equal(row.account_id, 500123456);
    assert.equal(row.wn7_30d, 1600.5);
    assert.equal(row.wn8_30d, null);
    assert.deepEqual(row.languages, []);
    assert.equal(row.measured_at.toISOString(), "2026-12-30T21:00:00.000Z");
  });

  test("an account with no verified garage reads as unverified, not empty", () => {
    const row = toTanksBoardRow(raw, new Map());
    assert.equal(row.garage, null);
    assert.equal(row.garage_verified_at, null);
  });

  test("a verified garage is matched on the account whatever type the id came back as", () => {
    const garages = garagesByAccount([
      { account_id: "500123456", garage: 640, verified_at: "2026-12-29T10:00:00Z" },
      { account_id: 1, garage: 5, verified_at: "2026-12-29T10:00:00Z" },
    ]);
    const row = toTanksBoardRow(raw, garages);
    assert.equal(row.garage, 640);
    assert.equal(row.garage_verified_at?.toISOString(), "2026-12-29T10:00:00.000Z");
  });

  test("an empty tier tally stays an array", () => {
    const row = toTanksBoardRow({ ...raw, tanks_by_tier: null }, new Map());
    assert.deepEqual(row.tanks_by_tier, []);
  });
});
