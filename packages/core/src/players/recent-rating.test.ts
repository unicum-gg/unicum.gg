import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { RatingMetric } from "@unicum.gg/shared/constants/rating";
import {
  playedRecently,
  recentBattlesSql,
  recentRatingSql,
} from "./recent-rating";

const DAY = 86_400_000;
const render = (q: SQL) => new PgDialect().sqlToQuery(q).sql;

// The window columns are written when a snapshot lands, so an account that
// stopped playing keeps the figures of the window it last played in. Every
// reader withholds them once the last battle is older than the window: the
// recruitment pools and the resolve clan aggregate count a member's battles
// through `recentBattlesSql` for exactly that reason.
describe("recentBattlesSql", () => {
  test("reads the 30-day battles only while the last battle is inside the window", () => {
    assert.equal(
      render(recentBattlesSql()),
      "CASE WHEN p.last_battle_at >= now() - interval '30 days' THEN p.battles_30d END",
    );
  });

  test("reads the caller's alias", () => {
    assert.match(render(recentBattlesSql("m")), /^CASE WHEN m\.last_battle_at .* THEN m\.battles_30d END$/);
  });
});

describe("recentRatingSql", () => {
  test("withholds the reader's WN rating on the same condition", () => {
    assert.equal(
      render(recentRatingSql(RatingMetric.Wn8)),
      `CASE WHEN p.last_battle_at >= now() - interval '30 days' THEN p."wn8_30d" END`,
    );
  });

  test("reads WNX for PR and WTR, which have no value over a window", () => {
    for (const metric of [RatingMetric.Pr, RatingMetric.Wtr]) {
      assert.match(render(recentRatingSql(metric)), /"wnx_30d"/);
    }
  });
});

describe("playedRecently", () => {
  const now = Date.UTC(2027, 0, 2);

  test("an account that never played has played nothing recently", () => {
    assert.equal(playedRecently(null, now), false);
  });

  test("a battle exactly 30 days ago is still inside the window, like the SQL's >=", () => {
    assert.equal(playedRecently(new Date(now - 30 * DAY), now), true);
  });

  test("a battle a moment past 30 days is outside it", () => {
    assert.equal(playedRecently(new Date(now - 30 * DAY - 1), now), false);
  });
});
