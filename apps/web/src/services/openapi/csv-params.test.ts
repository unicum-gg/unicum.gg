import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { csvNumbers, csvParam } from "./csv-params";

const params = (qs: string) => new URLSearchParams(qs);

describe("csvParam", () => {
  test("reads a comma-separated list", () => {
    assert.deepEqual(csvParam(params("modes=ctf,comp7"), "modes"), [
      "ctf",
      "comp7",
    ]);
  });

  test("an absent parameter is no filter", () => {
    assert.equal(csvParam(params(""), "modes"), undefined);
  });

  test("an EMPTY parameter is no filter, not an empty selection", () => {
    // `?modes=` is what a filter row writes when a reader clears it. Read as a
    // selection of nothing it becomes `IN ()`, so clearing a filter would empty
    // the page rather than restore it.
    assert.equal(csvParam(params("modes="), "modes"), undefined);
    assert.equal(csvParam(params("modes=,,"), "modes"), undefined);
  });

  test("drops the blanks a trailing comma leaves", () => {
    assert.deepEqual(csvParam(params("modes=ctf,,comp7,"), "modes"), [
      "ctf",
      "comp7",
    ]);
  });

  test("trims, since a shared link often carries spaces", () => {
    assert.deepEqual(csvParam(params("modes=ctf, comp7"), "modes"), [
      "ctf",
      "comp7",
    ]);
  });
});

describe("csvNumbers", () => {
  test("reads a list of numbers", () => {
    assert.deepEqual(csvNumbers(params("tiers=8,9,10"), "tiers"), [8, 9, 10]);
  });

  test("drops what is not a number rather than failing the request", () => {
    // The reader cannot see the URL, so one bad chip narrows by the others.
    assert.deepEqual(csvNumbers(params("tiers=8,x,10"), "tiers"), [8, 10]);
  });

  test("a list of nothing but rubbish is no filter", () => {
    assert.equal(csvNumbers(params("tiers=x,y"), "tiers"), undefined);
  });

  test("keeps zero, which is a tier the catalogue really stores", () => {
    // `filter(Boolean)` on the numbers would have dropped it, and the event
    // vehicles' tier 0 is a real value one row over in the mode economy.
    assert.deepEqual(csvNumbers(params("tiers=0,10"), "tiers"), [0, 10]);
  });
});
