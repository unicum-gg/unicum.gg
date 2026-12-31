import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { TANKS_BOARD_PUBLISHED_DEPTH, toPlayerBoardRanks } from "./board-ranks-shape";

describe("toPlayerBoardRanks", () => {
  test("a player on both boards carries both places", () => {
    assert.deepEqual(
      toPlayerBoardRanks(
        { rank: 12, ranked: 577000, tanks: 812 },
        { rank: 3, ranked: 150, followers: 361742 },
      ),
      {
        tanks: { rank: 12, ranked: 577000, tanks: 812 },
        streamer: { rank: 3, ranked: 150, followers: 361742 },
      },
    );
  });

  test("a board the player is not on is absent, not a rank of nothing", () => {
    const ranks = toPlayerBoardRanks({ rank: null, ranked: 577000, tanks: null }, null);
    assert.equal(ranks.tanks, null);
    assert.equal(ranks.streamer, null);
  });

  test("a streamer whose followers were never read is not ranked among them", () => {
    const ranks = toPlayerBoardRanks(
      { rank: 1, ranked: 10, tanks: 900 },
      { rank: null, ranked: 150, followers: null },
    );
    assert.equal(ranks.streamer, null);
  });
});

describe("the tanks place past the published board", () => {
  test("is shown up to the board's depth and dropped beyond it", () => {
    const at = (rank: number) =>
      toPlayerBoardRanks({ rank, ranked: 587732, tanks: 400 }, null).tanks;
    assert.ok(at(TANKS_BOARD_PUBLISHED_DEPTH));
    assert.equal(at(TANKS_BOARD_PUBLISHED_DEPTH + 1), null);
    assert.equal(at(462797), null);
  });
});
