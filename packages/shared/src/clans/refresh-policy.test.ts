import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { sql } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import {
  CLAN_CADENCE_MS,
  ClanSizeBucket,
  clanCadenceSecsSql,
  clanDueAtSql,
  clanRefreshDueAt,
  clanSizeBucket,
  clanSizeBucketSql,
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
  test("reads a large clan daily and an empty one monthly", () => {
    assert.deepEqual(CLAN_CADENCE_MS, {
      [ClanSizeBucket.Large]: DAY_MS,
      [ClanSizeBucket.Medium]: 2 * DAY_MS,
      [ClanSizeBucket.Small]: 4 * DAY_MS,
      [ClanSizeBucket.Solo]: 14 * DAY_MS,
      [ClanSizeBucket.Empty]: 30 * DAY_MS,
    });
  });
});

describe("clanRefreshDueAt", () => {
  test("adds the cadence of the clan's size to the read instant", () => {
    const from = Date.UTC(2026, 11, 13, 12);
    assert.equal(clanRefreshDueAt(30, from).getTime(), from + DAY_MS);
    assert.equal(clanRefreshDueAt(12, from).getTime(), from + 2 * DAY_MS);
    assert.equal(clanRefreshDueAt(5, from).getTime(), from + 4 * DAY_MS);
    assert.equal(clanRefreshDueAt(1, from).getTime(), from + 14 * DAY_MS);
    assert.equal(clanRefreshDueAt(0, from).getTime(), from + 30 * DAY_MS);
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
      2, 345_600,
      1, 1_209_600,
      0, 2_592_000,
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
      2, 345_600,
      1, 1_209_600,
      0, 2_592_000,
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
