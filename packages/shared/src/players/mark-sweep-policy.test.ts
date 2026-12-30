import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  MARK_SWEEP_CLAIM,
  MARK_SWEEP_STAND_DOWN_SHARE,
  markSweepClaimSize,
  shouldStandDown,
} from "./mark-sweep-policy";

describe("shouldStandDown", () => {
  test("lets the pass run at the health China was measured at", () => {
    // 2026-12-30, nothing running: every living clan inside its own cadence.
    assert.equal(shouldStandDown(0, 32_327), false);
    // The worst reading taken while the tournament back-catalogue seed ran,
    // which is the load this sweep is meant to be comparable to.
    assert.equal(shouldStandDown(20, 32_318), false);
  });

  test("stops the pass once the rotation is past the share", () => {
    const tracked = 32_000;
    const atThreshold = tracked * MARK_SWEEP_STAND_DOWN_SHARE;
    // Strictly greater, so a realm sitting exactly on the line carries on
    // rather than flapping between the two states on one clan.
    assert.equal(shouldStandDown(atThreshold, tracked), false);
    assert.equal(shouldStandDown(atThreshold + 1, tracked), true);
  });

  test("a realm with nothing tracked is not a reason to stop", () => {
    // 0/0 is NaN and every comparison against it is false, so this asserts the
    // intent rather than the arithmetic: an unjudgeable realm is not a failing
    // one, and must never read as one.
    assert.equal(shouldStandDown(0, 0), false);
    assert.equal(shouldStandDown(5, 0), false);
  });
});

describe("markSweepClaimSize", () => {
  test("claims a full round when no limit was named", () => {
    assert.equal(markSweepClaimSize(undefined, 0), MARK_SWEEP_CLAIM);
    assert.equal(markSweepClaimSize(undefined, 10_000), MARK_SWEEP_CLAIM);
  });

  test("never claims past the limit it was given", () => {
    assert.equal(markSweepClaimSize(10, 0), 10);
    assert.equal(markSweepClaimSize(120, 0), MARK_SWEEP_CLAIM);
    assert.equal(markSweepClaimSize(120, 100), 20);
  });

  test("a limit already met claims nothing rather than claiming backwards", () => {
    // A negative LIMIT is a database error rather than an empty round, so the
    // floor is what keeps the end of the pass an ordinary exit.
    assert.equal(markSweepClaimSize(50, 50), 0);
    assert.equal(markSweepClaimSize(50, 73), 0);
  });
});
