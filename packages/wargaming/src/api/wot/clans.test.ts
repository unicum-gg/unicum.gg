import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { ApiClansResource } from "./clans";
import { Region } from "../../region";
import { WargamingApiError } from "../../client/transport";
import type { Transport } from "../../client/transport";

/**
 * EU clan 500,261,855, which Wargaming refuses on its own with a permanent 504
 * and which poisons any request holding it. Measured 2027-01-02, with several
 * more like it in 500,261,600 to 500,262,500.
 */
const POISON = 500_261_855;

const apiError = (code: string) =>
  new WargamingApiError(code, `Wargaming API error: ${code}`);

/**
 * A transport whose `wgFetch` answers for every id asked for, except that any
 * request naming an id in `refuse` fails whole with `code`. That contagion IS
 * the defect under test: a flat batch loses the clans beside a bad id.
 */
function fakeTransport(refuse: Set<number>, code = "SOURCE_NOT_AVAILABLE") {
  const asked: number[][] = [];
  const transport = {
    async wgFetch(_region: Region, _path: string, query: Record<string, string>) {
      const ids = String(query.clan_id).split(",").map(Number);
      asked.push(ids);
      if (ids.some((id) => refuse.has(id))) throw apiError(code);
      return Object.fromEntries(ids.map((id) => [String(id), { tag: `C${id}` }]));
    },
  } as unknown as Transport;
  return { transport, asked };
}

const clanIds = (count: number, from = 500_261_800) =>
  Array.from({ length: count }, (_, i) => from + i);

describe("ApiClansResource.infoBatch", () => {
  test("keeps the clans beside an id wargaming will not serve", async () => {
    const ids = clanIds(100);
    assert.ok(ids.includes(POISON), "the poison id must be in the batch");
    const { transport, asked } = fakeTransport(new Set([POISON]));
    const res = new ApiClansResource(transport, Region.EU);

    const out = await res.infoBatch({ clanIds: ids, fields: ["tag"] });

    assert.equal(out.size, 99, "every clan but the refused one comes back");
    assert.equal(out.has(POISON), false);
    // Halving, not one at a time: a hundred ids are cornered in far fewer than
    // a hundred requests, which is what makes the degradation affordable.
    assert.ok(asked.length < 20, `cornered in ${asked.length} requests`);
    assert.ok(asked.some((batch) => batch.length === 1 && batch[0] === POISON));
  });

  test("corners several bad ids in the same batch", async () => {
    const ids = clanIds(100);
    const bad = new Set([ids[3], ids[47], POISON]);
    const { transport } = fakeTransport(bad);
    const res = new ApiClansResource(transport, Region.EU);

    const out = await res.infoBatch({ clanIds: ids, fields: ["tag"] });

    assert.equal(out.size, 97);
    for (const id of bad) assert.equal(out.has(id), false);
  });

  test("does NOT split a quota refusal", async () => {
    // Splitting one sends two requests to a bucket that has just said no, then
    // four. The transport refuses to retry a quota refusal for that reason and
    // this must not undo it: one request, and the chunk is simply lost.
    const ids = clanIds(100);
    const { transport, asked } = fakeTransport(
      new Set([POISON]),
      "REQUEST_LIMIT_EXCEEDED",
    );
    const res = new ApiClansResource(transport, Region.EU);

    const out = await res.infoBatch({ clanIds: ids, fields: ["tag"] });

    assert.equal(asked.length, 1, "asked once and gave up");
    assert.equal(out.size, 0);
  });

  test("rethrows a quota refusal under strict rather than answering empty", async () => {
    const { transport } = fakeTransport(
      new Set([POISON]),
      "REQUEST_LIMIT_EXCEEDED",
    );
    const res = new ApiClansResource(transport, Region.EU);

    await assert.rejects(
      () => res.infoBatch({ clanIds: clanIds(100), fields: ["tag"], strict: true }),
      (err: unknown) =>
        err instanceof WargamingApiError && err.code === "REQUEST_LIMIT_EXCEEDED",
    );
  });

  test("a source refusing every half is an outage, not a bad id", async () => {
    // The two are told apart by asking for less, so an outage bottoms out at
    // one id per request and answers with nothing rather than inventing ids.
    const ids = clanIds(8);
    const { transport } = fakeTransport(new Set(ids));
    const res = new ApiClansResource(transport, Region.EU);

    const out = await res.infoBatch({ clanIds: ids, fields: ["tag"] });

    assert.equal(out.size, 0);
  });

  test("still throws under strict when the realm refuses everything", async () => {
    // The regression this nearly shipped with. Bisecting an outage bottoms out
    // at one id per request and every leaf returns rather than throwing, so the
    // chunk resolves and `strict` would never fire: the drain reading "not in
    // the Map" as "this clan no longer exists" is how 1,480 clans were deleted
    // from a seed on China, five per pass, which is what `strict` was written
    // for. A chunk that learned NOTHING stays a failure.
    const ids = clanIds(8);
    const { transport } = fakeTransport(new Set(ids));
    const res = new ApiClansResource(transport, Region.EU);

    await assert.rejects(
      () => res.infoBatch({ clanIds: ids, fields: ["tag"], strict: true }),
      (err: unknown) =>
        err instanceof WargamingApiError && err.code === "SOURCE_NOT_AVAILABLE",
    );
  });

  test("a chunk with one hole is not a failure under strict", async () => {
    // The other side of the same line: 99 clans came back, so the call learned
    // plenty and must not throw over the one it could not read.
    const ids = clanIds(100);
    const { transport } = fakeTransport(new Set([POISON]));
    const res = new ApiClansResource(transport, Region.EU);

    const out = await res.infoBatch({
      clanIds: ids,
      fields: ["tag"],
      strict: true,
    });

    assert.equal(out.size, 99);
  });

  test("asks once and splits nothing when every id answers", async () => {
    const ids = clanIds(100);
    const { transport, asked } = fakeTransport(new Set());
    const res = new ApiClansResource(transport, Region.EU);

    const out = await res.infoBatch({ clanIds: ids, fields: ["tag"] });

    assert.equal(out.size, 100);
    assert.equal(asked.length, 1, "the ordinary read is untouched");
  });
});
