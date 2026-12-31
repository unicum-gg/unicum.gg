import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  floorToSampleInterval,
  followerTotal,
  liveSampleRows,
  samplingCoversWindow,
  STREAMER_SAMPLE_INTERVAL_MS,
  streamedHours,
} from "./live-samples";

describe("floorToSampleInterval", () => {
  test("a late tick lands on the instant it belongs to", () => {
    assert.equal(
      floorToSampleInterval(new Date("2026-12-31T10:07:42Z")).toISOString(),
      "2026-12-31T10:05:00.000Z",
    );
    assert.equal(STREAMER_SAMPLE_INTERVAL_MS, 300_000);
  });
});

describe("liveSampleRows", () => {
  const at = new Date("2026-12-31T10:07:42Z");

  test("one row per live channel, at the floored instant", () => {
    const rows = liveSampleRows(
      [
        { userId: "1", viewerCount: 120 },
        { userId: "2", viewerCount: 0 },
      ],
      at,
    );
    assert.deepEqual(
      rows.map((r) => [r.twitchUserId, r.viewers, r.sampledAt.toISOString()]),
      [
        ["1", 120, "2026-12-31T10:05:00.000Z"],
        ["2", 0, "2026-12-31T10:05:00.000Z"],
      ],
    );
  });

  test("a channel listed twice is one stream", () => {
    const rows = liveSampleRows(
      [
        { userId: "1", viewerCount: 120 },
        { userId: "1", viewerCount: 121 },
      ],
      at,
    );
    assert.equal(rows.length, 1);
  });

  test("a reading that cannot be trusted is not stored", () => {
    assert.deepEqual(
      liveSampleRows(
        [
          { userId: "", viewerCount: 5 },
          { userId: "3", viewerCount: -1 },
          { userId: "4", viewerCount: 1.5 },
        ],
        at,
      ),
      [],
    );
  });
});

describe("followerTotal", () => {
  test("reads the total an app token gets back", () => {
    assert.equal(followerTotal({ total: 377, data: [], pagination: {} }), 377);
  });

  test("anything else is unknown, never zero", () => {
    assert.equal(followerTotal({ data: [] }), null);
    assert.equal(followerTotal({ total: "377" }), null);
    assert.equal(followerTotal(null), null);
  });
});

describe("streamedHours", () => {
  test("each sample is one five-minute interval on air", () => {
    assert.equal(streamedHours(12), 1);
    assert.equal(streamedHours(1), 0.1);
    assert.equal(streamedHours(30), 2.5);
  });

  test("no sample is no time on air", () => {
    assert.equal(streamedHours(0), 0);
  });
});

describe("samplingCoversWindow", () => {
  const now = Date.parse("2027-01-07T00:00:00Z");
  test("full once the first sample is a whole window old", () => {
    assert.equal(samplingCoversWindow(new Date("2026-12-31T00:00:00Z"), 7, now), true);
    assert.equal(samplingCoversWindow(new Date("2026-12-31T00:00:01Z"), 7, now), false);
  });
  test("no sample at all covers nothing", () => {
    assert.equal(samplingCoversWindow(null, 7, now), false);
  });
});
