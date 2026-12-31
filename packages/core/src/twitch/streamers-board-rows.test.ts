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
  samples_7d: null,
  avg_viewers_7d: null,
  peak_viewers_7d: null,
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

describe("the viewer columns", () => {
  test("a channel not live in the window streamed nothing and has no viewers", () => {
    const row = toStreamersBoardRow(raw);
    assert.equal(row.hours_7d, 0);
    assert.equal(row.avg_viewers_7d, null);
    assert.equal(row.peak_viewers_7d, null);
  });

  test("samples become hours and the average a whole viewer count", () => {
    const row = toStreamersBoardRow({
      ...raw,
      samples_7d: "36",
      avg_viewers_7d: "152.6666",
      peak_viewers_7d: 301,
    });
    assert.equal(row.hours_7d, 3);
    assert.equal(row.avg_viewers_7d, 153);
    assert.equal(row.peak_viewers_7d, 301);
  });
});
