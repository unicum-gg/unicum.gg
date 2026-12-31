import assert from "node:assert/strict";
import test from "node:test";

import { tallyQueries } from "@unicum.gg/core/db/query-tally";
import { readTanksBoard } from "@unicum.gg/core/players/tanks-board";
import {
  getStreamerFollowerRank,
  getStreamersBoard,
} from "@unicum.gg/core/twitch/streamers-board";
import { Region } from "@unicum.gg/wargaming";

const REGION = (process.env.TEST_REGION ?? "eu") as Region;

/**
 * What the boards whose logic is SQL cost, in statements: the count does not
 * move with the machine or the network, so one more is a change to the code.
 * Each figure is set on its measurement (2026-12-31), never above it.
 */
export function boardsTests(): void {
  test("Statements: the streamers board is ONE query", async () => {
    const { value: result, tally } = await tallyQueries(() => getStreamersBoard(REGION));
    assert.ok(result.length > 0, `no streamer on ${REGION}: this measured an empty read`);
    // One: the streamers, their player rows, clans and seven days of viewer
    // samples in a single statement. A second would be a read per streamer.
    assert.ok(
      result.every((r) => typeof r.hours_7d === "number"),
      "the viewer columns are missing: the samples are no longer joined in the board's read",
    );
    assert.equal(
      tally.statements.length,
      1,
      `the streamers board issued ${tally.statements.length} statements instead of one`,
    );
  });

  test("Statements: a streamer's rank by followers is ONE query", async () => {
    const [first] = await getStreamersBoard(REGION);
    assert.ok(first, `no streamer on ${REGION}`);
    const { value, tally } = await tallyQueries(() =>
      getStreamerFollowerRank(REGION, first.account_id),
    );
    assert.ok(value?.rank != null, "a streamer with read followers came back unranked");
    // One: the account's channel, the channel count and the channels ahead, in
    // a single statement with its CTEs.
    assert.equal(
      tally.statements.length,
      1,
      `the streamer rank issued ${tally.statements.length} statements instead of one`,
    );
  });

  test("Statements: the tanks board is the ranking plus one garage read", async () => {
    const { value: result, tally } = await tallyQueries(() =>
      readTanksBoard(REGION, { limit: 100 }),
    );
    assert.ok(result.length > 0, `no ranked account on ${REGION}: this measured an empty read`);
    // Two: the ranking, then the verified garages of the rows kept, by key.
    // Anything more is a garage read per row.
    assert.equal(
      tally.statements.length,
      2,
      `the tanks board issued ${tally.statements.length} statements instead of two`,
    );
  });
}
