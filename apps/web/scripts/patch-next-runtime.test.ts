import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { deferSizeProbe, hasDeferredSizeProbe } from "./patch-next-runtime";

/**
 * The probe as `app-page-turbo.runtime.prod.js` carries it, copied from the
 * bundle rather than retyped, with the surrounding statements kept so the match
 * has to find it inside other code.
 */
const BUNDLED =
  'if(r.fetchCache&&r.cacheControl)this.x(e);let i=JSON.stringify(t).length;' +
  'if(r.fetchCache&&i>2097152&&!this.hasCustomCacheHandler&&!r.isImplicitBuildTimeCache){' +
  'let t=`Failed to set Next.js data cache for ${r.fetchUrl||e}, items over 2MB can not be cached (${i} bytes)`;' +
  'if(this.dev)throw Error(t);console.warn(t);return}await this.cacheHandler.set(n,t,a)';

/** The same site in another bundle, minified to different names. */
const OTHER_NAMES =
  'let aQ=JSON.stringify(aD).length;' +
  'if(aM.fetchCache&&aQ>2097152&&!this.hasCustomCacheHandler&&!aM.isImplicitBuildTimeCache){' +
  'console.warn(aQ);return}';

/**
 * Run a bundle fragment for one combination of flags and report what it did.
 *
 * This is the assertion that matters: the reordering is only safe if the branch
 * is taken on exactly the same inputs as before, and still names the real size
 * when it warns. `data` counts its own serializations, so a run can also say
 * whether the bytes were walked at all, which is the whole point of the change.
 */
async function run(
  source: string,
  flags: { fetchCache: boolean; custom: boolean; implicit: boolean; size: number },
): Promise<{ warned: string | null; serialized: number }> {
  let serialized = 0;
  const data = {
    toJSON() {
      serialized++;
      return "x".repeat(flags.size);
    },
  };
  let warned: string | null = null;
  const ctx = {
    fetchCache: flags.fetchCache,
    isImplicitBuildTimeCache: flags.implicit,
    fetchUrl: "/api/thing",
  };
  const self = {
    hasCustomCacheHandler: flags.custom,
    dev: false,
    x() {},
    cacheHandler: { set() {} },
  };
  const body = `return (async () => { ${source} })()`;
  // `n` and `a` are the cache key and context the real function computed
  // further up; the fragment keeps the statement that uses them so the match
  // has to leave it alone, so they are supplied rather than declared.
  const fn = new Function("t", "r", "e", "console", "n", "a", body);
  // `this.dev` and `this.hasCustomCacheHandler` are read off the receiver.
  await fn.call(
    self,
    data,
    ctx,
    "/key",
    {
      warn: (message: string) => {
        warned = message;
      },
    },
    "/key",
    ctx,
  );
  return { warned, serialized };
}

const CASES = [
  { name: "fetch cache, custom handler, huge", fetchCache: true, custom: true, implicit: false, size: 3_000_000 },
  { name: "fetch cache, no custom handler, huge", fetchCache: true, custom: false, implicit: false, size: 3_000_000 },
  { name: "fetch cache, no custom handler, small", fetchCache: true, custom: false, implicit: false, size: 10 },
  { name: "fetch cache, implicit build cache, huge", fetchCache: true, custom: false, implicit: true, size: 3_000_000 },
  { name: "page cache, huge", fetchCache: false, custom: true, implicit: false, size: 3_000_000 },
  { name: "page cache, no custom handler, huge", fetchCache: false, custom: false, implicit: false, size: 3_000_000 },
];

describe("deferSizeProbe", () => {
  test("moves the probe behind the flags that read it", () => {
    const out = deferSizeProbe(BUNDLED);
    assert.notEqual(out, BUNDLED);
    assert.ok(hasDeferredSizeProbe(out));
    assert.ok(!out.includes("let i=JSON.stringify(t).length;"));
  });

  test("keeps whatever names the bundler chose", () => {
    const out = deferSizeProbe(OTHER_NAMES);
    assert.ok(hasDeferredSizeProbe(out));
    assert.ok(out.includes("(aQ=JSON.stringify(aD).length)>2097152"));
  });

  test("leaves the rest of the bundle byte for byte", () => {
    const out = deferSizeProbe(BUNDLED);
    assert.ok(out.startsWith("if(r.fetchCache&&r.cacheControl)this.x(e);"));
    assert.ok(out.endsWith("await this.cacheHandler.set(n,t,a)"));
  });

  test("is idempotent", () => {
    const once = deferSizeProbe(BUNDLED);
    assert.equal(deferSizeProbe(once), once);
  });

  test("does nothing to a bundle that has no probe", () => {
    const source = "let i=JSON.stringify(t).length;console.log(i)";
    assert.equal(deferSizeProbe(source), source);
    assert.ok(!hasDeferredSizeProbe(source));
  });

  test("warns on exactly the same inputs, with the same size in the message", async () => {
    const after = deferSizeProbe(BUNDLED);
    for (const c of CASES) {
      const a = await run(BUNDLED, c);
      const b = await run(after, c);
      assert.equal(b.warned, a.warned, `warning differs: ${c.name}`);
    }
  });

  test("refuses over the limit and accepts under it, both before and after", async () => {
    const after = deferSizeProbe(BUNDLED);
    const over = { fetchCache: true, custom: false, implicit: false, size: 3_000_000 };
    const under = { ...over, size: 10 };
    assert.match(String((await run(BUNDLED, over)).warned), /items over 2MB/);
    assert.match(String((await run(after, over)).warned), /items over 2MB/);
    assert.match(String((await run(after, over)).warned), /\(3000002 bytes\)/);
    assert.equal((await run(after, under)).warned, null);
  });

  test("stops walking the bytes for the entries the limit cannot reject", async () => {
    const after = deferSizeProbe(BUNDLED);
    const skipped = { fetchCache: true, custom: true, implicit: false, size: 3_000_000 };
    assert.equal((await run(BUNDLED, skipped)).serialized, 1);
    assert.equal((await run(after, skipped)).serialized, 0);
  });

  test("still walks them when the limit can reject", async () => {
    const after = deferSizeProbe(BUNDLED);
    const judged = { fetchCache: true, custom: false, implicit: false, size: 10 };
    assert.equal((await run(after, judged)).serialized, 1);
  });
});
