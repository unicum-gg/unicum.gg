import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  BREAKER_MAX_SHARE,
  BREAKER_MIN_ASKED,
  breakerTripped,
  confirmedErasures,
  controlsAnswered,
  controlsResolved,
  ErasureSignal,
  erasureSignal,
  namesToResolve,
} from "./detect";

describe("erasureSignal", () => {
  test("reads no record as vanished", () => {
    assert.equal(erasureSignal(null), ErasureSignal.Vanished);
  });

  test("reads a record with no battles as reset", () => {
    // The state every requested account with a record was in: battles 0 where
    // up to 109,454 had been stored.
    assert.equal(erasureSignal({ battles: 0, nickname: "user4284904682" }), ErasureSignal.Reset);
  });

  test("reads any battle count as an account in use", () => {
    assert.equal(erasureSignal({ battles: 1, nickname: "Straik" }), ErasureSignal.None);
  });
});

describe("namesToResolve", () => {
  test("asks each name once, whatever its case, and skips blanks", () => {
    assert.deepEqual(
      namesToResolve([
        { accountId: 1, names: ["Seiken", "seiken", ""] },
        { accountId: 2, names: ["  ", "user42"] },
      ]),
      ["Seiken", "user42"],
    );
  });
});

describe("confirmedErasures", () => {
  test("confirms a candidate no name leads back to", () => {
    assert.deepEqual(confirmedErasures([{ accountId: 1, names: ["Seiken"] }], new Set()), [1]);
  });

  test("clears a candidate whose name still resolves to it, as a locked or unplayed account does", () => {
    assert.deepEqual(confirmedErasures([{ accountId: 1, names: ["xmAn1"] }], new Set([1])), []);
  });

  test("confirms a candidate whose name now belongs to another account", () => {
    // Two of twenty vanished accounts: the name had been taken by somebody else.
    assert.deepEqual(
      confirmedErasures([{ accountId: 504166325, names: ["bandyta83"] }], new Set([747403608])),
      [504166325],
    );
  });

  test("never confirms a candidate it had no name to ask about", () => {
    assert.deepEqual(confirmedErasures([{ accountId: 1, names: [""] }], new Set()), []);
  });
});

describe("breakerTripped", () => {
  test("holds below the asked floor, however many are signalled", () => {
    assert.equal(breakerTripped(BREAKER_MIN_ASKED - 1, BREAKER_MIN_ASKED - 1), false);
  });

  test("holds at the measured rate of 0.66%", () => {
    assert.equal(breakerTripped(5_000, 33), false);
  });

  test("lets a purged creation wave through: 9% on Asia's 2016 accounts", () => {
    assert.equal(breakerTripped(8_051, 725), false);
  });

  test("trips above the ceiling", () => {
    const asked = 10_000;
    assert.equal(breakerTripped(asked, Math.floor(asked * BREAKER_MAX_SHARE) + 1), true);
  });
});

describe("controlsAnswered", () => {
  test("trusts a batch where one live control reads as played", () => {
    const readings = new Map([
      [1, null],
      [2, { battles: 4210, nickname: "Alive" }],
    ]);
    assert.equal(controlsAnswered(readings, [1, 2]), true);
  });

  test("refuses a batch where every control reads as erased or is missing", () => {
    // An empty account/info answer reads every account as vanished, the
    // controls with them.
    const readings = new Map([[1, { battles: 0, nickname: "x" }]]);
    assert.equal(controlsAnswered(readings, [1, 2]), false);
    assert.equal(controlsAnswered(new Map(), []), false);
  });
});

describe("controlsResolved", () => {
  test("trusts a search that found a control, refuses one that found none", () => {
    // INVALID_SEARCH comes back from the SDK as an empty list, which would
    // otherwise read as "no name leads back" for the whole chunk.
    assert.equal(controlsResolved(new Set([7, 42]), [42]), true);
    assert.equal(controlsResolved(new Set(), [42]), false);
  });
});
