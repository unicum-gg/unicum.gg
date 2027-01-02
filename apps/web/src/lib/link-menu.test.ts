import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { MenuKey, isPlainClick, nextMenuIndex } from "./link-menu";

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

describe("nextMenuIndex", () => {
  const all = [true, true, true];

  test("Down from outside the menu lands on the first item, Up on the last", () => {
    assert.equal(nextMenuIndex(all, -1, MenuKey.Down), 0);
    assert.equal(nextMenuIndex(all, -1, MenuKey.Up), 2);
  });

  test("the ends wrap like a native select", () => {
    assert.equal(nextMenuIndex(all, 2, MenuKey.Down), 0);
    assert.equal(nextMenuIndex(all, 0, MenuKey.Up), 2);
  });

  test("a disabled item is stepped over in both directions", () => {
    const gap = [true, false, true];
    assert.equal(nextMenuIndex(gap, 0, MenuKey.Down), 2);
    assert.equal(nextMenuIndex(gap, 2, MenuKey.Up), 0);
  });

  test("Home and End go to the first and last enabled item", () => {
    const edges = [false, true, true, false];
    assert.equal(nextMenuIndex(edges, 2, MenuKey.Home), 1);
    assert.equal(nextMenuIndex(edges, 1, MenuKey.End), 2);
  });

  test("a menu with nothing enabled gives the focus nowhere", () => {
    assert.equal(nextMenuIndex([false, false], -1, MenuKey.Down), -1);
    assert.equal(nextMenuIndex([], -1, MenuKey.Down), -1);
  });

  test("a key the menu does not handle moves nothing", () => {
    assert.equal(nextMenuIndex(all, 1, "Enter"), -1);
  });
});
