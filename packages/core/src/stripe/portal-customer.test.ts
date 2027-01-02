import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { portalCustomerCandidates } from "./portal-customer";

describe("portalCustomerCandidates", () => {
  test("opens a one-off donor's portal on their profile customer", () => {
    // They hold no subscription, which used to answer "no subscription" and
    // left them no way back to a receipt.
    assert.deepEqual(portalCustomerCandidates(null, "cus_profile"), ["cus_profile"]);
  });

  test("puts the pledge's customer first", () => {
    assert.deepEqual(portalCustomerCandidates("cus_sub", "cus_profile"), [
      "cus_sub",
      "cus_profile",
    ]);
  });

  test("lists a customer both records share once", () => {
    assert.deepEqual(portalCustomerCandidates("cus_same", "cus_same"), ["cus_same"]);
  });

  test("is empty for a reader who never paid", () => {
    assert.deepEqual(portalCustomerCandidates(undefined, null), []);
  });
});
