import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { perRegion, prepared } from "./prepared";

// The module under test is imported by relative path and pulls no env, no
// database and no barrel, which is what keeps this runnable in CI.
type TestRegion = "eu" | "na" | "asia" | "cn";
const as = (region: TestRegion) => region as unknown as Parameters<ReturnType<typeof perRegion<number>>>[0];

describe("perRegion", () => {
  test("builds once per region and never again", () => {
    let builds = 0;
    const get = perRegion<number>(() => {
      builds += 1;
      return builds;
    });

    assert.equal(get(as("eu")), 1);
    assert.equal(get(as("eu")), 1, "a second read of the same region rebuilt it");
    assert.equal(get(as("eu")), 1);
    assert.equal(
      builds,
      1,
      "the builder ran more than once for one region, so every call would pay the preparation it exists to avoid",
    );
  });

  test("each region gets its own, because each reads its own tables", () => {
    const seen: string[] = [];
    const get = perRegion<string>((region) => {
      seen.push(String(region));
      return `prepared_${String(region)}`;
    });

    assert.equal(get(as("eu")), "prepared_eu");
    assert.equal(get(as("na")), "prepared_na");
    assert.equal(get(as("asia")), "prepared_asia");
    assert.equal(get(as("eu")), "prepared_eu", "eu came back with another region's statement");
    assert.deepEqual(
      seen,
      ["eu", "na", "asia"],
      "the builder was called with something other than each region exactly once",
    );
  });

  test("the region is what the caller passed, so a name can carry it", () => {
    // The prepared statement's name has to differ per region (Postgres keys them
    // by name per session), so the builder must receive the region itself rather
    // than an index or a copy.
    const get = perRegion<Parameters<(r: unknown) => void>[0]>((region) => region);
    for (const region of ["eu", "na", "asia", "cn"] as const) {
      assert.equal(get(as(region)), region);
    }
  });

  test("a builder returning undefined is not cached as a hit", () => {
    // `undefined` is the one value the Map lookup cannot tell from a miss, so
    // this pins what happens rather than leaving it to be discovered: it
    // rebuilds. No caller should return it, and this says so in a test instead
    // of a comment.
    let builds = 0;
    const get = perRegion<number | undefined>(() => {
      builds += 1;
      return undefined;
    });
    get(as("eu"));
    get(as("eu"));
    assert.equal(builds, 2, "undefined is indistinguishable from an empty slot");
  });
});

describe("prepared", () => {
  test("builds once, for the tables that are not per region", () => {
    let builds = 0;
    const get = prepared(() => {
      builds += 1;
      return builds;
    });
    assert.equal(get(), 1);
    assert.equal(get(), 1);
    assert.equal(builds, 1, "the builder ran twice, so a caller pays the preparation on every read");
  });

  test("caches undefined, unlike perRegion, since there is no key to miss on", () => {
    // The keyed version cannot tell `undefined` from an empty slot; this one
    // tracks whether it has built, so a builder returning undefined still runs
    // once. Pinned because the two helpers differ here and nothing else says so.
    let builds = 0;
    const get = prepared<undefined>(() => {
      builds += 1;
      return undefined;
    });
    get();
    get();
    assert.equal(builds, 1);
  });
});
