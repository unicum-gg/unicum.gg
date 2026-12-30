import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { serialize, deserialize } from "node:v8";
import { gzipSync } from "node:zlib";
import {
  GZIP_MAGIC,
  deflateEntry,
  inflateEntry,
} from "./cache-entry-codec.js";

/** An entry of the shape the handler stores: Next's payload, plus its own two
 * fields. The HTML is repetitive on purpose, as a page's markup is. */
function entry(size: number) {
  const html = `<!DOCTYPE html><html><body>${"<div class='row'>cell</div>".repeat(size)}</body></html>`;
  return {
    value: { kind: "PAGE", html, headers: { "x-next-cache": "1" }, status: 200 },
    lastModified: 1767100000000,
    tags: ["/eu/players/Straik"],
  };
}

describe("ISR entry codec", () => {
  test("an entry survives the round trip byte for byte", async () => {
    const buf = serialize(entry(400));
    const back = await inflateEntry(await deflateEntry(buf));
    assert.deepEqual(back, buf);
    // What the handler actually does with it, which is the point of the bytes
    // being identical rather than merely equivalent.
    assert.deepEqual(deserialize(back), entry(400));
  });

  test("compressing is what the byte budgets are spent on", async () => {
    const buf = serialize(entry(2000));
    const stored = await deflateEntry(buf);
    // Asserted as a floor rather than an exact figure: zlib's output is its own
    // business and may change between Node versions. The claim this pins is the
    // one the handler's budgets rest on, that an entry shrinks by a large
    // factor, and 4x is well under the 8x measured on the real home page.
    assert.ok(
      buf.length / stored.length > 4,
      `expected a large reduction, got ${(buf.length / stored.length).toFixed(1)}x`,
    );
    assert.deepEqual([stored[0], stored[1]], GZIP_MAGIC);
  });

  test("an entry written before this existed is still readable", async () => {
    // The regression that would empty the whole store: every entry in Redis on
    // the deploy that introduces this is a bare `v8.serialize`, and reading one
    // as though it were gzipped would turn every cached page into a cold render.
    const buf = serialize(entry(50));
    assert.deepEqual(await inflateEntry(buf), buf);
    assert.deepEqual(deserialize(await inflateEntry(buf)), entry(50));
  });

  test("a v8 buffer never opens on gzip's magic number", () => {
    // Which is what makes the test above safe rather than lucky.
    for (const size of [0, 1, 10, 500, 5000]) {
      const buf = serialize(entry(size));
      assert.notDeepEqual([buf[0], buf[1]], GZIP_MAGIC);
    }
  });

  test("a buffer too short to carry the magic number is passed through", async () => {
    for (const probe of [
      Buffer.alloc(0),
      Buffer.from([GZIP_MAGIC[0]]),
      Buffer.from([0xff, 0x0f]),
    ]) {
      assert.deepEqual(await inflateEntry(probe), probe);
    }
  });

  test("a gzip stream written by anything else reads back", async () => {
    // The codec must not depend on having compressed the entry itself: a
    // handler running an older level, or a future one, writes a valid stream at
    // a different setting and this one has to read it.
    const buf = serialize(entry(100));
    for (const level of [1, 6, 9]) {
      assert.deepEqual(await inflateEntry(gzipSync(buf, { level })), buf);
    }
  });

  test("a truncated gzip stream rejects rather than returning rubbish", async () => {
    // The handler catches it and falls through to its in-memory tier, which is
    // only correct while a corrupt entry is an error rather than a short read.
    const stored = await deflateEntry(serialize(entry(100)));
    await assert.rejects(() => inflateEntry(stored.subarray(0, stored.length - 8)));
  });
});
