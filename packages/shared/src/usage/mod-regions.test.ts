import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { publishedModRegions } from "./mod-regions";

const row = (region: string, battles: number) => ({
  region,
  users: battles > 0 ? 10 : 0,
  battles,
  activeMonth: battles > 0 ? 4 : 0,
});

describe("publishedModRegions", () => {
  test("drops a realm with no mod battle", () => {
    // China serves the battles section from 2026-12-31 so its readers can
    // upload by hand, and runs no mod. Listed, it would be a row of zeros
    // under a heading that reads "where the mod is used".
    const rows = [row("eu", 3777), row("na", 1679), row("asia", 66), row("cn", 0)];
    assert.deepEqual(
      publishedModRegions(rows).map((r) => r.region),
      ["eu", "na", "asia"],
    );
  });

  test("keeps a realm with few battles, which is a true figure", () => {
    // Asia held 66 against Europe's 3,777 and belongs on the list: small is
    // not the same claim as none.
    assert.deepEqual(
      publishedModRegions([row("asia", 1)]).map((r) => r.region),
      ["asia"],
    );
  });

  test("keeps the order it was given, which is the served order", () => {
    const rows = [row("eu", 2), row("na", 1), row("asia", 3)];
    assert.deepEqual(
      publishedModRegions(rows).map((r) => r.region),
      ["eu", "na", "asia"],
    );
  });

  test("answers an empty list rather than throwing on one", () => {
    assert.deepEqual(publishedModRegions([]), []);
  });
});
