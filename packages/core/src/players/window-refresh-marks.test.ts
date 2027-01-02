import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { SLICE_MS, markAfterBatch, sliceEnd } from "./window-refresh-marks";

const HOUR = 3_600_000;
const t0 = new Date(Date.UTC(2026, 11, 22, 2, 18));
const at = (hours: number) => new Date(t0.getTime() + hours * HOUR);

describe("sliceEnd", () => {
  test("a backlog is selected six hours of timeline at a time", () => {
    assert.equal(SLICE_MS, 6 * HOUR);
    assert.deepEqual(sliceEnd(t0, at(38)), at(6));
  });

  test("a caught-up tick selects up to the instant it started, not past it", () => {
    assert.deepEqual(sliceEnd(t0, at(1)), at(1));
  });

  test("nothing is left once the mark has reached the start of the tick", () => {
    assert.equal(sliceEnd(at(1), at(1)), null);
    assert.equal(sliceEnd(at(2), at(1)), null);
  });
});

describe("markAfterBatch", () => {
  test("steps just short of the next unprocessed crossing, so its instant is selected again", () => {
    const next = { crossedAt: at(3) };
    assert.equal(markAfterBatch(next, at(6)).getTime(), at(3).getTime() - 1);
  });

  test("the last batch of a slice finishes the whole slice", () => {
    assert.deepEqual(markAfterBatch(undefined, at(6)), at(6));
  });
});
