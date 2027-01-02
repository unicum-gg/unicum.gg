import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  FIRST_STORED_VIEW_FORMAT,
  REPLAY_VIEW_FORMAT,
  replayObjectKeys,
  replayViewKey,
} from "./replay-objects";

describe("replayViewKey", () => {
  test("keeps the decoded answer beside the file, its format in the name", () => {
    assert.equal(
      replayViewKey("eu/2026/12/01/123-5.wotreplay", 23),
      "eu/2026/12/01/123-5.wotreplay.view23.json.gz",
    );
  });
});

describe("replayObjectKeys", () => {
  test("names the file and the answer under every format it was ever kept in", () => {
    const keys = replayObjectKeys("k.wotreplay");
    assert.equal(keys[0], "k.wotreplay");
    // The store began at format 20, so 20 to 23 and nothing before.
    assert.equal(keys.length, REPLAY_VIEW_FORMAT - FIRST_STORED_VIEW_FORMAT + 2);
    assert.ok(keys.includes(replayViewKey("k.wotreplay", 20)));
    assert.ok(keys.includes(replayViewKey("k.wotreplay", REPLAY_VIEW_FORMAT)));
    assert.ok(!keys.includes(replayViewKey("k.wotreplay", 19)));
  });
});
