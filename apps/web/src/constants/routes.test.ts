import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Region } from "@unicum.gg/wargaming";
import ROUTES from "./routes";

describe("the player boards' addresses", () => {
  test("EU reads at the region-less address, every other region under its prefix", () => {
    assert.equal(ROUTES.PLAYERS_STREAMERS(Region.EU), "/players/streamers");
    assert.equal(ROUTES.PLAYERS_STREAMERS(Region.NA), "/na/players/streamers");
    assert.equal(ROUTES.PLAYERS_TANKS(Region.EU), "/players/tanks");
    assert.equal(ROUTES.PLAYERS_TANKS(Region.ASIA), "/asia/players/tanks");
  });

  test("a language view hangs off its board, strict one level deeper", () => {
    assert.equal(ROUTES.PLAYERS_TANKS_BY_LANGUAGE(Region.EU, "fr"), "/players/tanks/lang/fr");
    assert.equal(
      ROUTES.PLAYERS_TANKS_BY_LANGUAGE(Region.NA, "fr", true),
      "/na/players/tanks/lang/fr/strict",
    );
  });
});
