// How an ISR entry is laid down in Redis, and read back.
//
// Its own module so it can be tested: the handler beside it opens a Redis
// connection on import, which a unit test must not do, and this half is pure
// (bytes in, bytes out). See `cache-entry-codec.test.ts`.
const zlib = require("node:zlib");

/**
 * Entries are gzipped on the way into Redis, which is what the handler's byte
 * budgets are really spent on. Measured on the real stored shape (a
 * `v8.serialize` of the home page's entry, 1,718,457 bytes) on 2026-12-30:
 *
 *   level 1: 261,719 bytes (6.6x)  level 4: 215,528 (8.0x)  level 6: 196,470 (8.7x)
 *
 * Level 4 is the knee: 8x for 8.4ms to write and 3.8ms to read back and
 * deserialise, of which 0.4ms is the deserialisation that was always paid. The
 * read is the hot path, and those milliseconds buy skipping a 300-700ms render.
 * What it actually buys is reach: the tail tier held 3,399 entries at 677kB
 * apiece against its 2 GiB, and at 8x the same budget reaches about 27,000
 * pages, which is the difference between caching a crawled profile and
 * rendering it again.
 */
const GZIP_LEVEL = Number(process.env.NEXT_ISR_GZIP_LEVEL) || 4;

/**
 * Gzip's own first two bytes. What tells a compressed entry from one written
 * before this existed, which is what lets it ship without emptying the store: a
 * `v8.serialize` buffer opens on 0xFF (measured: `ff 0f 6f`), never on `1f 8b`,
 * so the test cannot be ambiguous and the older entries stay readable until
 * their TTL retires them.
 */
const GZIP_MAGIC = [0x1f, 0x8b];

/**
 * Compress an entry.
 *
 * ASYNC on purpose, here and in `inflateEntry`. `gzipSync` would hold the event
 * loop for those milliseconds on every read, and this project reads its own
 * event-loop stalls to decide whether to raise the Cloudflare challenge
 * (`apps/sentinel`), so a synchronous codec would be feeding the one signal
 * that must not be forged. These run on libuv's threadpool instead.
 *
 * A refusal from zlib yields the buffer unchanged rather than nothing: stored
 * raw still serves the page, where stored not at all costs a render.
 *
 * @param {Buffer} buf
 * @returns {Promise<Buffer>}
 */
function deflateEntry(buf) {
  return new Promise((resolve) => {
    zlib.gzip(buf, { level: GZIP_LEVEL }, (err, out) => resolve(err ? buf : out));
  });
}

/**
 * Read an entry back, compressed or not.
 *
 * @param {Buffer} raw
 * @returns {Promise<Buffer>}
 */
function inflateEntry(raw) {
  const compressed =
    raw.length > 1 && raw[0] === GZIP_MAGIC[0] && raw[1] === GZIP_MAGIC[1];
  if (!compressed) return Promise.resolve(raw);
  return new Promise((resolve, reject) => {
    zlib.gunzip(raw, (err, out) => (err ? reject(err) : resolve(out)));
  });
}

module.exports = { GZIP_LEVEL, GZIP_MAGIC, deflateEntry, inflateEntry };
