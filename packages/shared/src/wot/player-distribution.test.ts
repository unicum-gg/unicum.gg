import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  bucketEdges,
  bucketIndexOf,
  percentileOf,
  RATING_DOMAINS,
  RATING_RANGES,
  WINRATE_DOMAIN,
  WINRATE_RANGE,
  type DistributionBucket,
} from "./player-distribution";
import { RatingMetric } from "../constants/rating";

const BUCKETS: DistributionBucket[] = [
  { from: 0, to: 10, count: 10 },
  { from: 10, to: 20, count: 30 },
  { from: 20, to: 30, count: 60 },
];

describe("percentileOf", () => {
  test("is null for an empty population", () => {
    assert.equal(percentileOf([], 5), null);
    assert.equal(percentileOf([{ from: 0, to: 10, count: 0 }], 5), null);
  });

  test("interpolates inside the bucket holding the value", () => {
    assert.equal(percentileOf(BUCKETS, 15), (10 + 15) / 100);
    assert.equal(percentileOf(BUCKETS, 5), 0.05);
    assert.equal(percentileOf(BUCKETS, 25), (40 + 30) / 100);
  });

  test("two values a point apart in one bucket get different percentiles", () => {
    assert.ok((percentileOf(BUCKETS, 21) as number) < (percentileOf(BUCKETS, 22) as number));
  });

  test("a value on an edge counts the whole bucket below it", () => {
    assert.equal(percentileOf(BUCKETS, 10), 0.1);
    assert.equal(percentileOf(BUCKETS, 20), 0.4);
  });

  test("is zero below the first bucket and one at or above the last", () => {
    assert.equal(percentileOf(BUCKETS, -50), 0);
    assert.equal(percentileOf(BUCKETS, 0), 0);
    assert.equal(percentileOf(BUCKETS, 30), 1);
    assert.equal(percentileOf(BUCKETS, 1e9), 1);
  });

  test("a bucket spanning nothing counts as wholly below a value on its edge", () => {
    const buckets = [
      { from: 0, to: 0, count: 5 },
      { from: 0, to: 10, count: 5 },
    ];
    assert.equal(percentileOf(buckets, 0), 0.5);
  });
});

describe("bucketEdges", () => {
  test("adds an overflow bucket at each end of the win rate range", () => {
    const edges = bucketEdges(WINRATE_RANGE, WINRATE_DOMAIN);
    assert.equal(edges.length, WINRATE_RANGE.steps + 2);
    assert.deepEqual(edges[0], { from: 0, to: 0.3 });
    assert.deepEqual(edges[edges.length - 1], { from: 0.7, to: 1 });
  });

  test("win rate edges land on whole percentages rather than float drift", () => {
    const edges = bucketEdges(WINRATE_RANGE, WINRATE_DOMAIN);
    assert.deepEqual(edges[4], { from: 0.33, to: 0.34 });
    for (let i = 1; i < edges.length; i++) {
      assert.equal(edges[i].from, edges[i - 1].to);
      assert.equal(edges[i].from, Number(edges[i].from.toFixed(2)));
    }
  });

  test("rating histograms reach below zero so negative WN7 accounts are counted", () => {
    const edges = bucketEdges(RATING_RANGES[RatingMetric.Wn7], RATING_DOMAINS[RatingMetric.Wn7]);
    assert.deepEqual(edges[0], { from: -2000, to: 0 });
    assert.deepEqual(edges[1], { from: 0, to: 100 });
  });

  test("every metric's overflow bucket ends above where it starts", () => {
    for (const metric of Object.values(RatingMetric)) {
      const edges = bucketEdges(RATING_RANGES[metric], RATING_DOMAINS[metric]);
      const last = edges[edges.length - 1];
      assert.ok(last.to > last.from, `${metric} overflow ${last.from}..${last.to}`);
    }
  });
});

describe("bucketIndexOf", () => {
  test("finds the half-open bucket holding a value and clamps past the end", () => {
    assert.equal(bucketIndexOf(BUCKETS, 0), 0);
    assert.equal(bucketIndexOf(BUCKETS, 9.99), 0);
    assert.equal(bucketIndexOf(BUCKETS, 10), 1);
    assert.equal(bucketIndexOf(BUCKETS, 500), 2);
  });
});
