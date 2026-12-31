import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { RatingMetric } from "@unicum.gg/shared/constants/rating";
import {
  DEFAULT_STREAMERS_SORT,
  nextStreamersSort,
  sortStreamers,
  StreamersSortDirection,
  StreamersSortKey,
} from "./sort";

const row = (id: number, over: Record<string, number | null>) => ({
  account_id: id,
  battles: 1000,
  followers: null,
  hours_7d: 0,
  avg_viewers_7d: null,
  peak_viewers_7d: null,
  wn7: null,
  wn8: null,
  wnx: null,
  pr: null,
  wtr: null,
  wn7_30d: null,
  wn8_30d: null,
  wnx_30d: null,
  ...over,
});

const ids = (rows: { account_id: number }[]) => rows.map((r) => r.account_id);

describe("sortStreamers", () => {
  const rows = [
    row(1, { wn8: 1500, followers: 10, wnx_30d: 2000 }),
    row(2, { wn8: 2500, followers: null, wnx_30d: null }),
    row(3, { wn8: null, followers: 5000, wnx_30d: 1000 }),
  ];

  test("ranks by the rating the navbar shows, highest first", () => {
    assert.deepEqual(ids(sortStreamers(rows, DEFAULT_STREAMERS_SORT, RatingMetric.Wn8)), [2, 1, 3]);
  });

  test("an unknown value is last in both directions", () => {
    const desc = { key: StreamersSortKey.Followers, direction: StreamersSortDirection.Desc };
    const asc = { key: StreamersSortKey.Followers, direction: StreamersSortDirection.Asc };
    assert.deepEqual(ids(sortStreamers(rows, desc, RatingMetric.Wn8)), [3, 1, 2]);
    assert.deepEqual(ids(sortStreamers(rows, asc, RatingMetric.Wn8)), [1, 3, 2]);
  });

  test("the 30-day column falls back to WNX under PR or WTR", () => {
    const sort = { key: StreamersSortKey.Rating30d, direction: StreamersSortDirection.Desc };
    assert.deepEqual(ids(sortStreamers(rows, sort, RatingMetric.Wtr)), [1, 3, 2]);
  });

  test("ties keep a stable order", () => {
    const tied = [row(9, { wn8: 2000 }), row(4, { wn8: 2000 })];
    assert.deepEqual(ids(sortStreamers(tied, DEFAULT_STREAMERS_SORT, RatingMetric.Wn8)), [4, 9]);
  });
});

describe("the viewer columns", () => {
  test("rank by time on air, a channel never live last on its viewers", () => {
    const rows = [
      row(1, { hours_7d: 2, avg_viewers_7d: 40 }),
      row(2, { hours_7d: 10, avg_viewers_7d: null }),
      row(3, { hours_7d: 0, avg_viewers_7d: 900 }),
    ];
    const byHours = { key: StreamersSortKey.Hours, direction: StreamersSortDirection.Desc };
    const byViewers = { key: StreamersSortKey.AvgViewers, direction: StreamersSortDirection.Asc };
    assert.deepEqual(ids(sortStreamers(rows, byHours, RatingMetric.Wn8)), [2, 1, 3]);
    assert.deepEqual(ids(sortStreamers(rows, byViewers, RatingMetric.Wn8)), [1, 3, 2]);
  });
});

describe("nextStreamersSort", () => {
  test("the same column flips, another starts highest first", () => {
    const flipped = nextStreamersSort(DEFAULT_STREAMERS_SORT, StreamersSortKey.Rating);
    assert.equal(flipped.direction, StreamersSortDirection.Asc);
    const other = nextStreamersSort(flipped, StreamersSortKey.Followers);
    assert.deepEqual(other, { key: StreamersSortKey.Followers, direction: StreamersSortDirection.Desc });
  });
});
