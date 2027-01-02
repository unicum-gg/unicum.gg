import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readClanHalves } from "./portal-halves";

type Info = { id: number };

/**
 * A reader that records every call it was asked to make and answers for the ids
 * it was given, minus whatever is named absent (a clan Wargaming no longer
 * serves). `refuse` makes the matching half throw, which is a refusal rather
 * than an answer.
 */
function fakeReader(
  options: { absent?: number[]; refuse?: "portal" | "skip" | "both" } = {},
) {
  const calls: { ids: number[]; skipPortal: boolean }[] = [];
  const absent = new Set(options.absent ?? []);
  const read = async (ids: number[], skipPortal: boolean) => {
    calls.push({ ids, skipPortal });
    const refused =
      options.refuse === "both" ||
      (options.refuse === "portal" && !skipPortal) ||
      (options.refuse === "skip" && skipPortal);
    if (refused) throw new Error("REQUEST_LIMIT_EXCEEDED");
    return new Map<number, Info>(
      ids.filter((id) => !absent.has(id)).map((id) => [id, { id }]),
    );
  };
  return { calls, read };
}

const swallow = () => {};

describe("readClanHalves", () => {
  test("asks the portal only for the clans whose portal half is due", async () => {
    const { calls, read } = fakeReader();
    const { read: wasRead } = await readClanHalves(
      [1, 2, 3, 4],
      [2, 4],
      read,
      swallow,
    );
    const portal = calls.find((c) => !c.skipPortal);
    const skipped = calls.find((c) => c.skipPortal);
    assert.deepEqual(portal?.ids, [2, 4]);
    assert.deepEqual(skipped?.ids, [1, 3]);
    assert.deepEqual(wasRead.slice().sort(), [1, 2, 3, 4]);
  });

  // The steady state: a thirtieth of the catalogue is due on the portal on a
  // given day, so most ticks must cost one call rather than two.
  test("makes one call when nothing is due on the portal", async () => {
    const { calls, read } = fakeReader();
    await readClanHalves([1, 2, 3], [], read, swallow);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].skipPortal, true);
    assert.deepEqual(calls[0].ids, [1, 2, 3]);
  });

  test("makes one call when the whole batch is due on the portal", async () => {
    const { calls, read } = fakeReader();
    await readClanHalves([1, 2], [1, 2], read, swallow);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].skipPortal, false);
  });

  // The China 2026-12-05 failure: a refused call must not leave its clans
  // looking like ghosts, or the rotation stamps them and eats its own work.
  test("leaves a refused half's clans unread so they stay due", async () => {
    const { read } = fakeReader({ refuse: "portal" });
    const { infos, read: wasRead } = await readClanHalves(
      [1, 2, 3, 4],
      [2, 4],
      read,
      swallow,
    );
    assert.deepEqual(wasRead.slice().sort(), [1, 3]);
    assert.equal(infos.has(2), false);
    assert.equal(infos.has(4), false);
  });

  test("still serves the half that answered when the other is refused", async () => {
    const { read } = fakeReader({ refuse: "skip" });
    const { infos, read: wasRead } = await readClanHalves(
      [1, 2, 3, 4],
      [2, 4],
      read,
      swallow,
    );
    assert.deepEqual(wasRead.slice().sort(), [2, 4]);
    assert.deepEqual([...infos.keys()].sort(), [2, 4]);
  });

  test("reads nothing when both halves are refused", async () => {
    const { read } = fakeReader({ refuse: "both" });
    const { infos, read: wasRead } = await readClanHalves(
      [1, 2],
      [1],
      read,
      swallow,
    );
    assert.deepEqual(wasRead, []);
    assert.equal(infos.size, 0);
  });

  test("names both halves to the error handler, saying which paid the portal", async () => {
    const seen: { ids: number[]; skipPortal: boolean }[] = [];
    const { read } = fakeReader({ refuse: "both" });
    await readClanHalves([1, 2, 3], [1], read, (ids, skipPortal) =>
      seen.push({ ids, skipPortal }),
    );
    assert.equal(seen.length, 2);
    assert.deepEqual(
      seen.find((s) => !s.skipPortal)?.ids,
      [1],
    );
    assert.deepEqual(
      seen.find((s) => s.skipPortal)?.ids,
      [2, 3],
    );
  });

  // A clan the call answered for but did not carry is a GHOST: it was really
  // read, so it counts as read, and the caller sends it to the back of the
  // rotation. That is the state a refusal must never be confused with.
  test("counts a ghost as read so the caller can retire it", async () => {
    const { read } = fakeReader({ absent: [3] });
    const { infos, read: wasRead } = await readClanHalves(
      [1, 2, 3],
      [1],
      read,
      swallow,
    );
    assert.deepEqual(wasRead.slice().sort(), [1, 2, 3]);
    assert.equal(infos.has(3), false);
  });

  test("keeps the claim's order inside each half", async () => {
    const { calls, read } = fakeReader();
    await readClanHalves([9, 4, 7, 1], [4, 1], read, swallow);
    assert.deepEqual(calls.find((c) => !c.skipPortal)?.ids, [4, 1]);
    assert.deepEqual(calls.find((c) => c.skipPortal)?.ids, [9, 7]);
  });

  test("makes no call at all for an empty batch", async () => {
    const { calls, read } = fakeReader();
    const { read: wasRead } = await readClanHalves([], [], read, swallow);
    assert.equal(calls.length, 0);
    assert.deepEqual(wasRead, []);
  });
});
