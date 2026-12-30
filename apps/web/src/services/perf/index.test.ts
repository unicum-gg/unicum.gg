import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  currentTrace,
  traced,
  type PerfTrace,
} from "@unicum.gg/core/lib/perf-trace";
import { measuredRender } from "./index";

describe("measuredRender", () => {
  test("returns what the body returned", async () => {
    assert.equal(
      await measuredRender("/x", async () => 42),
      42,
    );
  });

  test("the body runs inside a trace, so nested spans are recorded", async () => {
    // The property the whole change rests on. A page's cost is spent in the
    // loaders it awaits, which record themselves with `traced()`, and those are
    // a no-op outside a scope: without this, instrumenting a page would log a
    // total and no breakdown, which is the state the handlers were in before
    // `measured` existed.
    let seen: PerfTrace | undefined;
    await measuredRender("/clans/{tag}", async () => {
      seen = currentTrace();
      await traced("load clan", async () => undefined);
      await traced("load members", async () => undefined);
    });
    assert.ok(seen, "no trace was active inside the body");
    const timing = seen.serverTiming();
    assert.match(timing, /desc="load clan"/);
    assert.match(timing, /desc="load members"/);
  });

  test("the label says it is a render, which an endpoint's never does", async () => {
    // Handler labels are inconsistent about the `/api` prefix, so a page and an
    // endpoint of the same path were indistinguishable in the log. Reading one
    // as the other is a mistake this project has actually made.
    let seen: PerfTrace | undefined;
    await measuredRender("/{region}/clans/{tag}", async () => {
      seen = currentTrace();
    });
    assert.equal(seen?.label, "render /{region}/clans/{tag}");
  });

  test("a body that throws does not swallow the error", async () => {
    // A page that fails must fail: `notFound()` and `redirect()` are thrown
    // here, so catching anything would turn a 404 into a blank profile.
    await assert.rejects(
      () =>
        measuredRender("/x", async () => {
          throw new Error("NEXT_NOT_FOUND");
        }),
      /NEXT_NOT_FOUND/,
    );
  });

  test("two renders do not share a trace", async () => {
    const labels: (string | undefined)[] = [];
    await Promise.all([
      measuredRender("/a", async () => {
        labels.push(currentTrace()?.label);
      }),
      measuredRender("/b", async () => {
        labels.push(currentTrace()?.label);
      }),
    ]);
    assert.deepEqual(labels.sort(), ["render /a", "render /b"]);
  });
});
