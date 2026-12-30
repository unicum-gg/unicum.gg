import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  finalPlacements,
  placeSpans,
  type PlacementStage,
} from "./tournament-placements";

/** One stage with a single group, from `[teamId, position]` pairs. */
function bracket(...rows: [number, number | null][]): PlacementStage {
  return {
    groups: [
      { standings: rows.map(([teamId, position]) => ({ teamId, position })) },
    ],
  };
}

/** One stage of parallel pools, each from `[teamId, position]` pairs. */
function pools(...groups: [number, number | null][][]): PlacementStage {
  return {
    groups: groups.map((rows) => ({
      standings: rows.map(([teamId, position]) => ({ teamId, position })),
    })),
  };
}

/** `placeSpans` input from a list of stored places, team ids counting from 1. */
function placesOf(...places: number[]): Map<number, number> {
  return new Map(places.map((place, i) => [i + 1, place]));
}

describe("placeSpans", () => {
  test("reads knockout ties as numbered by their worst place", () => {
    const spans = placeSpans(placesOf(1, 2, 4, 4, 8, 8, 8, 8));
    assert.deepEqual(spans.get(1), { from: 1, to: 1 });
    assert.deepEqual(spans.get(2), { from: 2, to: 2 });
    assert.deepEqual(spans.get(4), { from: 3, to: 4 });
    assert.deepEqual(spans.get(8), { from: 5, to: 8 });
  });

  test("reads round robin ties as numbered by their best place", () => {
    const spans = placeSpans(placesOf(1, 1, 1, 4, 4, 4, 4));
    assert.deepEqual(spans.get(1), { from: 1, to: 3 });
    assert.deepEqual(spans.get(4), { from: 4, to: 7 });
  });

  test("does not let the bottom of a round robin share first place", () => {
    // Asia 2000000490: read as a knockout, the four teams stored at 4 came out
    // as places 1 to 4, a gold medal each.
    const spans = placeSpans(placesOf(1, 1, 1, 4, 4, 4, 4));
    assert.equal(spans.get(4)!.from, 4);
  });

  test("numbers a field without ties one place per team", () => {
    const spans = placeSpans(placesOf(1, 2, 3));
    assert.deepEqual([...spans.entries()].sort((a, b) => a[0] - b[0]), [
      [1, { from: 1, to: 1 }],
      [2, { from: 2, to: 2 }],
      [3, { from: 3, to: 3 }],
    ]);
  });

  test("reads standings matching neither convention as ranks, never moving a team up", () => {
    const spans = placeSpans(placesOf(2, 2, 5));
    assert.deepEqual(spans.get(2), { from: 2, to: 3 });
    assert.deepEqual(spans.get(5), { from: 5, to: 5 });
  });

  test("returns nothing for no placements", () => {
    assert.equal(placeSpans(new Map()).size, 0);
  });
});

describe("finalPlacements", () => {
  test("returns nothing for a tournament with no stages", () => {
    assert.deepEqual(finalPlacements([]), []);
  });

  test("invents no winner from a stage of parallel pools", () => {
    // A qualifier drawn into pools numbers every pool from 1, so each pool
    // winner would otherwise read as a tournament winner.
    const stages = [pools([[1, 1], [2, 2]], [[3, 1], [4, 2]], [[5, 1], [6, 2]])];
    assert.deepEqual(finalPlacements(stages), []);
  });

  test("reads the knockout order of a single bracket, ties included", () => {
    const stages = [bracket([10, 4], [11, 1], [12, 4], [13, 2])];
    assert.deepEqual(finalPlacements(stages), [
      { teamId: 11, position: 1 },
      { teamId: 13, position: 2 },
      { teamId: 10, position: 4 },
      { teamId: 12, position: 4 },
    ]);
  });

  test("places a pool winner by the playoff, not by its pool", () => {
    // The 2v2 daily of 2017: team 7 won its pool of three and was knocked out
    // early in the playoff that followed.
    const stages = [
      pools([[7, 1], [8, 2], [9, 3]], [[1, 1], [2, 2], [3, 3]]),
      bracket([1, 1], [2, 2], [7, 4], [3, 4]),
    ];
    const result = finalPlacements(stages);
    assert.deepEqual(result.find((r) => r.teamId === 7), { teamId: 7, position: 4 });
    assert.deepEqual(result.filter((r) => r.position === 1), [
      { teamId: 1, position: 1 },
    ]);
    assert.equal(result.some((r) => r.teamId === 8 || r.teamId === 9), false);
  });

  test("reads a third place match as splitting the tie it was played for", () => {
    // EU 5000015153: the decider's winner had won the match FOR THIRD and was
    // crowned while the real winner was left unplaced.
    const stages = [
      bracket([1, 1], [2, 2], [3, 4], [4, 4]),
      bracket([4, 1], [3, 2]),
    ];
    assert.deepEqual(finalPlacements(stages), [
      { teamId: 1, position: 1 },
      { teamId: 2, position: 2 },
      { teamId: 4, position: 3 },
      { teamId: 3, position: 4 },
    ]);
  });

  test("keeps a real final stage whose teams held different places before it", () => {
    const stages = [
      bracket([1, 1], [2, 2], [3, 3], [4, 4]),
      bracket([2, 1], [1, 2]),
    ];
    assert.deepEqual(finalPlacements(stages), [
      { teamId: 2, position: 1 },
      { teamId: 1, position: 2 },
    ]);
  });

  test("places nobody from a bracket drawn and never played", () => {
    // Asia, 12 July 2022: eleven teams, eight recorded at 8 and three at 11,
    // nobody at first.
    const rows: [number, number][] = [];
    for (let id = 1; id <= 8; id++) rows.push([id, 8]);
    for (let id = 9; id <= 11; id++) rows.push([id, 11]);
    assert.deepEqual(finalPlacements([bracket(...rows)]), []);
  });

  test("places nobody from a round robin nobody played", () => {
    // Asia 2000001168: six teams, all of them 1st.
    const rows: [number, number][] = [1, 2, 3, 4, 5, 6].map((id) => [id, 1]);
    assert.deepEqual(finalPlacements([bracket(...rows)]), []);
  });

  test("leaves teams with no recorded position unplaced", () => {
    const stages = [bracket([1, 1], [2, 2], [3, null])];
    assert.deepEqual(finalPlacements(stages), [
      { teamId: 1, position: 1 },
      { teamId: 2, position: 2 },
    ]);
  });

  test("reads the last single bracket when pools come after it", () => {
    const stages = [bracket([1, 1], [2, 2]), pools([[1, 1]], [[2, 1]])];
    assert.deepEqual(finalPlacements(stages), [
      { teamId: 1, position: 1 },
      { teamId: 2, position: 2 },
    ]);
  });
});
