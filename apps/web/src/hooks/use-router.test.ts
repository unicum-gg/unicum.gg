import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { arrivalOptions } from "./use-router";
import { takeOpening } from "@/components/tanks/detail/arrival";

describe("arrivalOptions", () => {
  test("a push into a vehicle's page keeps Next from scrolling and opens it at the top", () => {
    takeOpening();
    assert.deepEqual(arrivalOptions("/tanks", "/tanks/is-7", undefined), { scroll: false });
    assert.equal(takeOpening(), true);
  });

  test("a caller's own scroll wins", () => {
    assert.equal(arrivalOptions("/tanks", "/tanks/is-7", { scroll: true })?.scroll, true);
    takeOpening();
  });

  test("every other push is left to Next", () => {
    assert.deepEqual(arrivalOptions("/tanks", "/eu/players/Straik", undefined), {
      scroll: undefined,
    });
    assert.equal(takeOpening(), false);
  });
});
