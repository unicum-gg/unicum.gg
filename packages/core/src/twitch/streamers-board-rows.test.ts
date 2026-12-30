import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { type RawStreamersBoardRow, toStreamersBoardRow } from "./streamers-board-rows";

const raw: RawStreamersBoardRow = {
  account_id: "500123456",
  nickname: "Streamer",
  clan_tag: null,
  clan_color: null,
  battles: "41000",
  wn7: 1500,
  wn8: "2100.5",
  wnx: null,
  pr: null,
  wtr: 9000,
  wn7_30d: null,
  wn8_30d: null,
  wnx_30d: null,
  battles_30d: null,
  last_battle_at: "2026-12-30T20:00:00Z",
  twitch_login: "streamer",
  twitch_verified: true,
  followers: null,
};

describe("toStreamersBoardRow", () => {
  test("normalises what Postgres hands back", () => {
    const row = toStreamersBoardRow(raw);
    assert.equal(row.account_id, 500123456);
    assert.equal(row.battles, 41000);
    assert.equal(row.wn8, 2100.5);
    assert.equal(row.last_battle_at?.toISOString(), "2026-12-30T20:00:00.000Z");
  });

  test("a channel never read has unknown followers, not zero", () => {
    assert.equal(toStreamersBoardRow(raw).followers, null);
    assert.equal(toStreamersBoardRow({ ...raw, followers: "377" }).followers, 377);
  });

  test("an account never snapshotted has no battles rather than failing", () => {
    assert.equal(toStreamersBoardRow({ ...raw, battles: null }).battles, 0);
  });
});
