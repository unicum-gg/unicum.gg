import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { stallLine, type StallReading } from "./event-loop-lag";

/** A worker collecting flat out against a ceiling it cannot grow past. */
const COLLECTING: StallReading = {
  maxMs: 1248.4,
  p99Ms: 574.2,
  meanMs: 54.6,
  windowMs: 5000,
  rssMiB: 2252.3,
  heapUsedMiB: 1180.7,
  heapLimitMiB: 1230.2,
  gcMs: 2310.5,
};

/** The same stall on a worker with room, which is what it must look different from. */
const ROOMY: StallReading = {
  ...COLLECTING,
  heapUsedMiB: 430.1,
  gcMs: 42.3,
};

describe("stallLine", () => {
  test("keeps the prefix the sentinel counts on", () => {
    // `apps/sentinel` filters on /event-loop-lag/ alone, so this is the one
    // part of the format another service depends on.
    assert.match(stallLine(COLLECTING), /event-loop-lag/);
  });

  test("carries every field the old line carried", () => {
    const line = stallLine(COLLECTING);
    for (const field of ["max=1248ms", "p99=574ms", "mean=55ms", "window=5s", "rss=2252MiB"]) {
      assert.ok(line.includes(field), `${field} missing from ${line}`);
    }
  });

  test("says how much of the heap ceiling is spoken for", () => {
    assert.ok(stallLine(COLLECTING).includes("heap=1181/1230MiB 96%"));
  });

  test("says how much of the window went to collecting", () => {
    assert.ok(stallLine(COLLECTING).includes("gc=2311ms 46%"));
  });

  /**
   * The whole point of the two fields: a stall on a saturated heap and one on a
   * roomy heap must not read alike. RSS cannot separate them here, since every
   * worker sits near its kill threshold either way.
   */
  test("tells a collecting worker from a roomy one at the same RSS", () => {
    const collecting = stallLine(COLLECTING);
    const roomy = stallLine(ROOMY);
    assert.ok(collecting.includes("rss=2252MiB"));
    assert.ok(roomy.includes("rss=2252MiB"));
    assert.ok(collecting.includes("96%"));
    assert.ok(roomy.includes("heap=430/1230MiB 35%"));
    assert.ok(roomy.includes("gc=42ms 1%"));
  });

  test("omits a share it cannot compute rather than printing NaN", () => {
    const line = stallLine({ ...COLLECTING, heapLimitMiB: 0, windowMs: 0 });
    assert.ok(!line.includes("NaN"), line);
    assert.ok(!line.includes("Infinity"), line);
    assert.ok(line.includes("heap=1181/0MiB"));
    assert.ok(line.includes("gc=2311ms"));
  });

  test("rounds every figure to the unit, so a line stays one line", () => {
    assert.ok(!/\.\d/.test(stallLine(COLLECTING).replace("window=5s", "")));
  });
});
