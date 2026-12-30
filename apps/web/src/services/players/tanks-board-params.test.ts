import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { parseTanksBoardParams } from "./tanks-board-params";

const LIMITS = { maxLimit: 1000, defaultLimit: 100 };
const parse = (qs: string) => parseTanksBoardParams(new URLSearchParams(qs), LIMITS);

describe("parseTanksBoardParams", () => {
  test("an empty query is the default board", () => {
    assert.deepEqual(parse(""), { limit: 100, sort: "total", lang: null, strict: false });
  });

  test("the limit is clamped to the API's ceiling and never below one row", () => {
    assert.equal(parse("limit=5000").limit, 1000);
    assert.equal(parse("limit=-3").limit, 1);
    assert.equal(parse("limit=abc").limit, 100);
    assert.equal(parse("limit=0").limit, 100);
    assert.equal(parse("limit=250").limit, 250);
  });

  test("a tier sort is kept and anything else ranks by the total", () => {
    assert.equal(parse("sort=tier-10").sort, "tier-10");
    assert.equal(parse("sort=battles").sort, "total");
  });

  test("strict only when spelled true, and an empty lang is no filter", () => {
    assert.equal(parse("lang=fr&strict=1").strict, false);
    assert.equal(parse("lang=fr&strict=true").strict, true);
    assert.equal(parse("lang=").lang, null);
  });
});
