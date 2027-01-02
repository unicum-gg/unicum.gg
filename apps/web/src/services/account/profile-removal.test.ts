import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Region } from "@unicum.gg/wargaming";
import { confirmsRemoval, parseWargamingAccount, removalAvailable } from "./profile-removal";

describe("parseWargamingAccount", () => {
  test("reads the region and the account of Better Auth's key", () => {
    assert.deepEqual(parseWargamingAccount("eu-510581827"), { region: "eu", accountId: 510581827 });
  });

  test("refuses an unknown region or a key of another shape", () => {
    assert.equal(parseWargamingAccount("xx-1"), null);
    assert.equal(parseWargamingAccount("682018694"), null);
    assert.equal(parseWargamingAccount(null), null);
  });
});

describe("confirmsRemoval", () => {
  test("accepts the nickname whatever its case and the spaces around it", () => {
    assert.equal(confirmsRemoval("  lastplacehero ", "LastPlaceHero"), true);
  });

  test("refuses anything else, and refuses when there is no nickname to compare with", () => {
    assert.equal(confirmsRemoval("LastPlace", "LastPlaceHero"), false);
    assert.equal(confirmsRemoval("", ""), false);
    assert.equal(confirmsRemoval(undefined, "LastPlaceHero"), false);
  });
});

describe("removalAvailable", () => {
  test("is offered on the realms the erasure keeps an account out of, and not on China", () => {
    assert.equal(removalAvailable(Region.EU), true);
    assert.equal(removalAvailable(Region.ASIA), true);
    assert.equal(removalAvailable(Region.CN), false);
  });
});
