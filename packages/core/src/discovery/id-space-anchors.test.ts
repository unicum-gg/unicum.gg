import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { idSpaceAnchors } from "./id-space-anchors";

/** Europe's own size on 2027-01-02, which is what crashed the walk: 176,271
 * clan ids held, against a spread ceiling measured at under 125,000. */
const EUROPE_HELD = 176_271;
const EUROPE_FLOOR = 500_000_001;

describe("idSpaceAnchors", () => {
  test("reads a realm-sized set, which is the whole reason it exists", () => {
    // Shuffled rather than ascending: the walk is handed a Set built from two
    // queries, so the ids arrive in whatever order the rows did, and a function
    // that only worked on sorted input would pass a kinder test than reality.
    const ids = new Set<number>();
    for (let i = 0; i < EUROPE_HELD; i += 1) {
      ids.add(EUROPE_FLOOR + ((i * 7919) % EUROPE_HELD));
    }
    assert.equal(ids.size, EUROPE_HELD);
    assert.deepEqual(idSpaceAnchors(ids), {
      lo: EUROPE_FLOOR,
      hi: EUROPE_FLOOR + EUROPE_HELD - 1,
    });
  });

  test("answers null for a realm holding no clan", () => {
    assert.equal(idSpaceAnchors(new Set()), null);
    assert.equal(idSpaceAnchors([]), null);
  });

  test("reads a single id as both ends", () => {
    assert.deepEqual(idSpaceAnchors([500_123_456]), {
      lo: 500_123_456,
      hi: 500_123_456,
    });
  });

  test("does not depend on the order the ids arrive in", () => {
    const ascending = [4, 17, 92, 4_001];
    const shuffled = [92, 4_001, 4, 17];
    const expected = { lo: 4, hi: 4_001 };
    assert.deepEqual(idSpaceAnchors(ascending), expected);
    assert.deepEqual(idSpaceAnchors(shuffled), expected);
    assert.deepEqual(idSpaceAnchors([...ascending].reverse()), expected);
  });

  test("counts a repeated id once, since an id is a position", () => {
    // The caller's Set cannot repeat, but it is typed as an Iterable and the
    // two queries behind it can both name the same clan.
    assert.deepEqual(idSpaceAnchors([7, 7, 7]), { lo: 7, hi: 7 });
    assert.deepEqual(idSpaceAnchors([9, 2, 9, 2]), { lo: 2, hi: 9 });
  });

  test("reads China's space, which starts at 1 rather than at a prefix", () => {
    // The one realm whose ids are not region-prefixed, so a guard written as
    // "an id is nine digits" would pass every other realm and fail this one.
    assert.deepEqual(idSpaceAnchors([41_835, 4, 19_000]), {
      lo: 4,
      hi: 41_835,
    });
  });
});
