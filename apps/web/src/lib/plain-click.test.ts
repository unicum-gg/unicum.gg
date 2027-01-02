import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { isPlainClick } from "./plain-click";

const click = (over: Partial<Parameters<typeof isPlainClick>[0]> = {}) => ({
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...over,
});

describe("isPlainClick", () => {
  test("a primary click with no modifier is ours to answer", () => {
    assert.equal(isPlainClick(click()), true);
  });

  test("a click asking for a new tab, window or download is the browser's", () => {
    assert.equal(isPlainClick(click({ metaKey: true })), false);
    assert.equal(isPlainClick(click({ ctrlKey: true })), false);
    assert.equal(isPlainClick(click({ shiftKey: true })), false);
    assert.equal(isPlainClick(click({ altKey: true })), false);
  });

  test("a middle click opens a tab, so it is not plain", () => {
    assert.equal(isPlainClick(click({ button: 1 })), false);
  });
});
