import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { clanStanding, playerStanding, type ClanBoardRow, type PlayerBoardRow } from "./standing-shape";

const at = new Date("2026-12-20T20:00:00Z");
const computedAt = new Date("2027-01-01T04:50:00Z");

describe("playerStanding", () => {
  const row: PlayerBoardRow = {
    rating: 1850,
    rank: 12,
    of: 900,
    peak: 1900,
    matches: 140,
    wins: 90,
    computedAt,
    lastMatchAt: at,
  };

  test("a ranked player carries the board row, with the last match beside it", () => {
    const { lastMatchAt: _, ...board } = row;
    assert.deepEqual(playerStanding(row, { matches: 140, lastMatchAt: at }), {
      board,
      matches: 140,
      lastMatchAt: at,
    });
  });

  test("an unranked player who has played still gets their matches, so the page can say why", () => {
    assert.deepEqual(playerStanding(undefined, { matches: 4, lastMatchAt: at }), {
      board: null,
      matches: 4,
      lastMatchAt: at,
    });
  });

  test("a player who never played a decided match has nothing to render", () => {
    assert.equal(playerStanding(undefined, { matches: 0, lastMatchAt: null }), null);
  });
});

describe("clanStanding", () => {
  const lineup = Array.from({ length: 7 }, (_, i) => ({
    accountId: 100 + i,
    nickname: `p${i}`,
    rating: 1800 - i,
    rank: i + 1,
  }));
  const row: ClanBoardRow = { rating: 1797, rank: 3, players: 11, of: 40, lineup, computedAt };

  test("a ranked clan carries its row, and counts the players its row counted", () => {
    const standing = clanStanding(row, 99);
    assert.equal(standing?.rankedPlayers, 11);
    assert.deepEqual(standing?.board, { rating: 1797, rank: 3, of: 40, lineup, computedAt });
  });

  test("a clan short of a lineup gets its count, so the page can say how far it is", () => {
    assert.deepEqual(clanStanding(undefined, 4), { board: null, rankedPlayers: 4 });
  });

  test("a clan with no ranked player has nothing to render", () => {
    assert.equal(clanStanding(undefined, 0), null);
  });
});
