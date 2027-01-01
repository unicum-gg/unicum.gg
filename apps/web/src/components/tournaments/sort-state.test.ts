import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { compareValues, nextSort, readSortFromUrl, SortDirection } from "./sort-state";

const isColumn = (v: string): v is "a" | "b" => v === "a" || v === "b";

describe("nextSort", () => {
  test("a click cycles descending, ascending, then the table's own order", () => {
    const first = nextSort<"a" | "b">(null, "a");
    assert.deepEqual(first, { column: "a", direction: SortDirection.Desc });
    const second = nextSort(first, "a");
    assert.deepEqual(second, { column: "a", direction: SortDirection.Asc });
    assert.equal(nextSort(second, "a"), null);
  });

  test("another column starts over at descending", () => {
    assert.deepEqual(nextSort({ column: "a", direction: SortDirection.Asc }, "b"), {
      column: "b",
      direction: SortDirection.Desc,
    });
  });
});

describe("readSortFromUrl", () => {
  test("a missing dir reads as descending, what a first click gives", () => {
    assert.deepEqual(readSortFromUrl("?sort=a", isColumn), { column: "a", direction: SortDirection.Desc });
    assert.deepEqual(readSortFromUrl("?sort=b&dir=asc", isColumn), { column: "b", direction: SortDirection.Asc });
  });

  test("an unknown column is the table's own order", () => {
    assert.equal(readSortFromUrl("?sort=zzz", isColumn), null);
    assert.equal(readSortFromUrl("", isColumn), null);
  });
});

describe("compareValues", () => {
  test("strings collate, numbers subtract", () => {
    assert.ok(compareValues("alpha", "bravo") < 0);
    assert.ok(compareValues(3, 1) > 0);
    assert.equal(compareValues(2, 2), 0);
  });
});
