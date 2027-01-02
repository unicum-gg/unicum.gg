import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { sql } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import {
  CLAN_CADENCE_MS,
  CLAN_EVENTS_CADENCE_MS,
  CLAN_PORTAL_CADENCE_MS,
  ClanSizeBucket,
  clanCadenceSecsSql,
  clanDueAtSql,
  clanRefreshDueAt,
  clanSizeBucket,
  clanSizeBucketSql,
  isClanEventsDue,
  isClanPortalDue,
} from "./refresh-policy";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const dialect = new PgDialect();
const lastRefreshed = sql.raw(`"last_refreshed_at"`);
const members = sql.raw(`"members_count"`);

describe("clanSizeBucket", () => {
  test("puts each member count in its documented bucket", () => {
    const cases: [number, ClanSizeBucket][] = [
      [0, ClanSizeBucket.Empty],
      [1, ClanSizeBucket.Solo],
      [2, ClanSizeBucket.Small],
      [9, ClanSizeBucket.Small],
      [10, ClanSizeBucket.Medium],
      [29, ClanSizeBucket.Medium],
      [30, ClanSizeBucket.Large],
      [100, ClanSizeBucket.Large],
    ];
    for (const [count, bucket] of cases) {
      assert.equal(clanSizeBucket(count), bucket, `${count} members`);
    }
  });
});

describe("CLAN_CADENCE_MS", () => {
  test("reads a large clan daily and stretches the tail", () => {
    assert.deepEqual(CLAN_CADENCE_MS, {
      [ClanSizeBucket.Large]: DAY_MS,
      [ClanSizeBucket.Medium]: 2 * DAY_MS,
      [ClanSizeBucket.Small]: 10 * DAY_MS,
      [ClanSizeBucket.Solo]: 30 * DAY_MS,
      [ClanSizeBucket.Empty]: 60 * DAY_MS,
    });
  });

  // The cut has to fall where the reads buy least, which is the whole argument
  // for tiering in the first place: trading a large clan's day away to buy a
  // solo clan's fortnight would undo the design while reporting the same saving.
  test("leaves the two tiers a reader opens untouched", () => {
    assert.equal(CLAN_CADENCE_MS[ClanSizeBucket.Large], DAY_MS);
    assert.equal(CLAN_CADENCE_MS[ClanSizeBucket.Medium], 2 * DAY_MS);
  });

  test("never reads a smaller clan more often than a bigger one", () => {
    const order = [
      ClanSizeBucket.Large,
      ClanSizeBucket.Medium,
      ClanSizeBucket.Small,
      ClanSizeBucket.Solo,
      ClanSizeBucket.Empty,
    ];
    for (let i = 1; i < order.length; i += 1) {
      assert.ok(
        CLAN_CADENCE_MS[order[i]] >= CLAN_CADENCE_MS[order[i - 1]],
        `${order[i]} must not be read more often than ${order[i - 1]}`,
      );
    }
  });

  // Measured on Europe 2027-01-02: 231,509 living clans in the buckets below,
  // against a rotation serving 588 an hour. The demand the cadences ask for is
  // what the header's arithmetic rests on, so it is pinned rather than left in
  // a comment that cannot fail.
  test("asks Europe's measured population for 1,727 reads an hour", () => {
    const population: Record<ClanSizeBucket, number> = {
      [ClanSizeBucket.Large]: 13_987,
      [ClanSizeBucket.Medium]: 28_384,
      [ClanSizeBucket.Small]: 104_539,
      [ClanSizeBucket.Solo]: 84_599,
      [ClanSizeBucket.Empty]: 0,
    };
    const perDay = Object.entries(population).reduce(
      (total, [bucket, held]) =>
        total + held / (CLAN_CADENCE_MS[bucket as ClanSizeBucket] / DAY_MS),
      0,
    );
    assert.equal(Math.round(perDay), 41_453);
    assert.equal(Math.round(perDay / 24), 1_727);
  });
});

describe("isClanPortalDue", () => {
  const now = Date.UTC(2027, 0, 2, 8);

  // A clan the id-space walk wrote has no portal read at all, and 83,380 of
  // them landed that way on Europe. Read as "not due" they would keep an empty
  // language list for the life of the row.
  test("a clan whose portal was never read is due", () => {
    assert.equal(isClanPortalDue(null, now), true);
  });

  test("holds a clan read inside the cadence", () => {
    const read = new Date(now - CLAN_PORTAL_CADENCE_MS + 1);
    assert.equal(isClanPortalDue(read, now), false);
  });

  test("is due again on the cadence exactly, not a millisecond later", () => {
    const read = new Date(now - CLAN_PORTAL_CADENCE_MS);
    assert.equal(isClanPortalDue(read, now), true);
  });

  // Thirty days rather than once and never again: a flag that can never be
  // corrected is the quiet wrongness this whole change exists to avoid.
  test("repeats monthly rather than never", () => {
    assert.equal(CLAN_PORTAL_CADENCE_MS, 30 * DAY_MS);
    assert.equal(isClanPortalDue(new Date(now - 31 * DAY_MS), now), true);
  });
});

describe("isClanEventsDue", () => {
  const now = Date.UTC(2027, 0, 2, 10);

  // 80,414 Europe rows, nearly all from the id-space walk. A clan whose feed
  // was never pulled shows an EMPTY one, which is the state most worth ending,
  // so it must read as due.
  test("a clan whose feed was never pulled is due", () => {
    assert.equal(isClanEventsDue(null, now), true);
  });

  test("holds a feed pulled inside the cadence", () => {
    assert.equal(
      isClanEventsDue(new Date(now - CLAN_EVENTS_CADENCE_MS + 1), now),
      false,
    );
  });

  test("is due again on the cadence exactly", () => {
    assert.equal(
      isClanEventsDue(new Date(now - CLAN_EVENTS_CADENCE_MS), now),
      true,
    );
  });

  // Spaced rather than dropped, because unlike the portal lookup this one buys
  // something a reader sees. A week is the trade; a month would not be.
  test("spaces the feed weekly rather than dropping or monthly", () => {
    assert.equal(CLAN_EVENTS_CADENCE_MS, 7 * DAY_MS);
    assert.ok(CLAN_EVENTS_CADENCE_MS < CLAN_PORTAL_CADENCE_MS);
  });

  // The feed is pulled by a page view too, through `/enqueue` and the on-demand
  // drain, which stamps the same column. So a clan somebody opened today is not
  // due however long the rotation has been away from it.
  test("treats a page view's own pull as the pull it is", () => {
    assert.equal(isClanEventsDue(new Date(now - 60_000), now), false);
  });
});

// The rotation only claims a clan when its SIZE cadence is up, so the size
// cadence caps the feed from below and the two cannot be read apart. This is
// the arithmetic the header publishes, and it is what says the change is worth
// making at all.
describe("the events pull Europe's population really asks for", () => {
  test("comes to 19,327 a day rather than 41,453", () => {
    const population: [ClanSizeBucket, number][] = [
      [ClanSizeBucket.Large, 13_986],
      [ClanSizeBucket.Medium, 28_385],
      [ClanSizeBucket.Small, 104_538],
      [ClanSizeBucket.Solo, 84_600],
    ];
    const perDay = population.reduce((total, [bucket, held]) => {
      const everyMs = Math.max(
        CLAN_CADENCE_MS[bucket],
        CLAN_EVENTS_CADENCE_MS,
      );
      return total + held / (everyMs / DAY_MS);
    }, 0);
    assert.equal(Math.round(perDay), 19_327);
  });
});

describe("clanRefreshDueAt", () => {
  test("adds the cadence of the clan's size to the read instant", () => {
    const from = Date.UTC(2026, 11, 13, 12);
    assert.equal(clanRefreshDueAt(30, from).getTime(), from + DAY_MS);
    assert.equal(clanRefreshDueAt(12, from).getTime(), from + 2 * DAY_MS);
    assert.equal(clanRefreshDueAt(5, from).getTime(), from + 10 * DAY_MS);
    assert.equal(clanRefreshDueAt(1, from).getTime(), from + 30 * DAY_MS);
    assert.equal(clanRefreshDueAt(0, from).getTime(), from + 60 * DAY_MS);
  });
});

describe("clanDueAtSql", () => {
  const query = dialect.sqlToQuery(clanDueAtSql(lastRefreshed, members));

  test("comes back parenthesised so a caller subtracting it gets the right sum", () => {
    assert.ok(query.sql.startsWith("("), query.sql);
    assert.ok(query.sql.endsWith(")"), query.sql);
  });

  test("treats a clan never read as due since the epoch", () => {
    assert.ok(
      query.sql.startsWith(`(coalesce("last_refreshed_at", 'epoch') + (case `),
      query.sql,
    );
  });

  test("generates one arm per bucket, largest first, with each cadence in seconds", () => {
    assert.equal(query.sql.match(/when "members_count" >= \$\d+ then/g)?.length, 5);
    assert.deepEqual(query.params, [
      30, 86_400,
      10, 172_800,
      2, 864_000,
      1, 2_592_000,
      0, 5_184_000,
    ]);
  });
});

describe("clanCadenceSecsSql", () => {
  test("casts each cadence so Postgres can divide by it", () => {
    const query = dialect.sqlToQuery(clanCadenceSecsSql(members));
    assert.equal(query.sql.match(/::numeric/g)?.length, 5);
    assert.deepEqual(query.params, [
      30, 86_400,
      10, 172_800,
      2, 864_000,
      1, 2_592_000,
      0, 5_184_000,
    ]);
  });
});

describe("clanSizeBucketSql", () => {
  test("resolves to the same buckets as the TypeScript twin, in the same order", () => {
    const query = dialect.sqlToQuery(clanSizeBucketSql(members));
    assert.deepEqual(query.params, [
      30, ClanSizeBucket.Large,
      10, ClanSizeBucket.Medium,
      2, ClanSizeBucket.Small,
      1, ClanSizeBucket.Solo,
      0, ClanSizeBucket.Empty,
    ]);
  });
});
