import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { startEarly, settle } from "./early-fetch";

const tick = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("early-fetch", () => {
  test("a value comes back unchanged", async () => {
    assert.deepEqual(settle(await startEarly(Promise.resolve({ a: 1 }))), {
      a: 1,
    });
  });

  test("null is a value, not a failure", async () => {
    assert.equal(settle(await startEarly(Promise.resolve(null))), null);
  });

  test("a payload of its own shape is not read as a failure", async () => {
    // The marker is a private symbol, so an endpoint answering with an
    // `error` field of its own is still a value.
    const payload = { error: "missing_names", status: 400 };
    assert.deepEqual(settle(await startEarly(Promise.resolve(payload))), payload);
  });

  test("a rejection does not throw at the start", async () => {
    const held = await startEarly(Promise.reject(new Error("boom")));
    // Reaching here at all is the assertion: nothing threw, and the awaiting
    // of a rejected promise did not take the caller down.
    assert.equal(typeof held, "object");
  });

  test("settle re-throws the error it caught, unchanged", async () => {
    const original = Object.assign(new Error("not found"), { status: 404 });
    const held = await startEarly(Promise.reject(original));
    assert.throws(
      () => settle(held),
      (err: unknown) => err === original,
    );
  });

  test("the call is already running before anything awaits it", async () => {
    let started = false;
    const held = startEarly(
      (async () => {
        started = true;
        await tick(5);
        return "done";
      })(),
    );
    // The body ran synchronously up to its first await, so the work is in
    // flight while the caller is still doing something else.
    assert.equal(started, true);
    assert.equal(settle(await held), "done");
  });

  test("two early calls overlap instead of queueing", async () => {
    // Asserted on the ORDER rather than on elapsed time: the claim is that the
    // second call does not wait for the first, and a wall-clock bound measures
    // how loaded the test runner is as much as it measures that.
    const order: string[] = [];
    const slow = startEarly(
      (async () => {
        order.push("slow:start");
        await tick(30);
        order.push("slow:end");
        return "slow";
      })(),
    );
    const fast = startEarly(
      (async () => {
        order.push("fast:start");
        await tick(1);
        order.push("fast:end");
        return "fast";
      })(),
    );
    // Both bodies reached their first await before anything was awaited, which
    // is what makes a render pay the slower of them rather than their sum.
    assert.deepEqual(order, ["slow:start", "fast:start"]);
    assert.equal(settle(await slow), "slow");
    assert.equal(settle(await fast), "fast");
    // And the fast one finished while the slow one was still running, rather
    // than after it, even though the slow one is awaited first.
    assert.deepEqual(order, [
      "slow:start",
      "fast:start",
      "fast:end",
      "slow:end",
    ]);
  });

  test("a failure held beside a success does not disturb it", async () => {
    const good = startEarly(Promise.resolve("ok"));
    const bad = startEarly(Promise.reject(new Error("nope")));
    assert.equal(settle(await good), "ok");
    const held = await bad;
    assert.throws(() => settle(held));
  });
});
