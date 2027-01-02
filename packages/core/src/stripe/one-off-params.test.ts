import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { CHAT_PACK_PURPOSE, oneOffSessionParams } from "./one-off-params";

describe("oneOffSessionParams", () => {
  test("asks for an invoice, or the billing portal lists nothing", () => {
    assert.deepEqual(oneOffSessionParams("u1", false).invoice_creation, { enabled: true });
    assert.deepEqual(oneOffSessionParams("u1", true).invoice_creation, { enabled: true });
  });

  test("puts the user on the payment intent so the webhook can attribute it", () => {
    assert.deepEqual(oneOffSessionParams("u1", false).payment_intent_data?.metadata, {
      userId: "u1",
    });
  });

  test("marks a chat pack apart from a donation", () => {
    assert.deepEqual(oneOffSessionParams("u1", true).payment_intent_data?.metadata, {
      userId: "u1",
      purpose: CHAT_PACK_PURPOSE,
    });
  });
});
