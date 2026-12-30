import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { CHAT_FREE_MODELS, CHAT_MODEL_SPECS, ChatModel } from "./models";

describe("CHAT_FREE_MODELS", () => {
  test("offers zero-priced models only", () => {
    // The free tier must never reach a model that bills, whatever the code
    // around it does.
    for (const id of CHAT_FREE_MODELS) {
      assert.equal(CHAT_MODEL_SPECS[id].listInputPerMillion, 0, id);
      assert.equal(CHAT_MODEL_SPECS[id].listOutputPerMillion, 0, id);
    }
  });

  test("does not fall back on nemotron", () => {
    // Benched on the week of 2026-12-30's real questions with the corrected
    // prompt, it still invented figures and presented a WN8 effect as WTR.
    assert.ok(!CHAT_FREE_MODELS.includes(ChatModel.NemotronLightningFree));
  });
});
