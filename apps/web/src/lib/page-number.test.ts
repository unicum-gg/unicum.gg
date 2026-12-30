import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { parsePageNumber } from "./page-number";

describe("parsePageNumber", () => {
  test("reads a plain integer above one", () => {
    assert.equal(parsePageNumber("2"), 2);
    assert.equal(parsePageNumber("4"), 4);
    assert.equal(parsePageNumber("120"), 120);
  });

  test("treats the first page as no page, since it is the bare section", () => {
    assert.equal(parsePageNumber("1"), null);
  });

  test("refuses every other spelling of a page", () => {
    // Each of these would otherwise be one more address for a page that
    // already has one, and a crawler will try them.
    for (const raw of ["02", "2e0", "2.0", "1.5", "+2", "-3", " 2", "2 ", "0", "abc", "2a", "0x2"])
      assert.equal(parsePageNumber(raw), null, raw);
  });

  test("refuses an absent or empty value", () => {
    assert.equal(parsePageNumber(null), null);
    assert.equal(parsePageNumber(undefined), null);
    assert.equal(parsePageNumber(""), null);
  });

  test("refuses a number past the safe integer range", () => {
    assert.equal(parsePageNumber("9007199254740993"), null);
    assert.equal(parsePageNumber(String(Number.MAX_SAFE_INTEGER)), Number.MAX_SAFE_INTEGER);
  });
});
