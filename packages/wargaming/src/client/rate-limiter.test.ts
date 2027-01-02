import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { RateLimiter, STANDALONE_RPS } from "./rate-limiter";

describe("RateLimiter", () => {
  test("a full bucket lets its capacity through at once", async () => {
    const limiter = new RateLimiter(3, 1);
    const start = Date.now();
    await Promise.all([limiter.acquire(), limiter.acquire(), limiter.acquire()]);
    assert.ok(Date.now() - start < 50);
  });

  test("a bucket of one at the Standalone ceiling spaces every call by 1/10 s", async () => {
    // Wargaming documents a Mobile (Standalone) application at ten requests a
    // second per IP, so six calls must span at least five intervals.
    assert.equal(STANDALONE_RPS, 10);
    const limiter = new RateLimiter(1, STANDALONE_RPS);
    const times: number[] = [];
    const start = Date.now();
    await Promise.all(
      Array.from({ length: 6 }, () =>
        limiter.acquire().then(() => times.push(Date.now() - start)),
      ),
    );
    const interval = 1000 / STANDALONE_RPS;
    assert.ok(times[5] >= 5 * interval - 20, `last call at ${times[5]}ms`);
    for (let i = 1; i < times.length; i++) {
      assert.ok(times[i] - times[i - 1] >= interval - 20, `gap ${i}: ${times[i] - times[i - 1]}ms`);
    }
  });
});
