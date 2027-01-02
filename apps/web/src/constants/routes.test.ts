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

describe("ROUTES.BATTLES", () => {
  test("the region-less address is every server, not Europe's", () => {
    // The one section on the site where that is true, and it is the whole
    // point of the catalogue being pooled: a map, a vehicle and a damage
    // figure mean the same thing on every server, so there is nothing to
    // compare within a realm.
    assert.equal(ROUTES.BATTLES(null), "/battles");
  });

  test("Europe has an address of its own rather than the bare one", () => {
    // Every other section shortcuts Europe to the region-less path. This one
    // cannot: that path is taken by the pooled catalogue, so `/eu/battles` is
    // a view in its own right and no longer redirects.
    assert.equal(ROUTES.BATTLES(Region.EU), "/eu/battles");
  });

  test("every other realm reads under its own prefix", () => {
    assert.equal(ROUTES.BATTLES(Region.NA), "/na/battles");
    assert.equal(ROUTES.BATTLES(Region.ASIA), "/asia/battles");
    assert.equal(ROUTES.BATTLES(Region.CN), "/cn/battles");
  });

  test("the sections that compare within a realm still shortcut Europe", () => {
    // The inconsistency above is deliberate and bounded: a rating only means
    // something inside its own server, so these have to name one.
    assert.equal(ROUTES.PLAYERS(Region.EU), "/players");
    assert.equal(ROUTES.TOURNAMENTS(Region.EU), "/tournaments");
    assert.equal(ROUTES.PLAYERS(Region.CN), "/cn/players");
  });
});

describe("the tournament rating boards' addresses", () => {
  test("filed under /players and /clans, EU at the region-less address", () => {
    assert.equal(ROUTES.PLAYERS_TOURNAMENTS(Region.EU), "/players/tournaments");
    assert.equal(ROUTES.PLAYERS_TOURNAMENTS(Region.NA), "/na/players/tournaments");
    assert.equal(ROUTES.CLANS_TOURNAMENTS(Region.EU), "/clans/tournaments");
    assert.equal(ROUTES.CLANS_TOURNAMENTS(Region.NA), "/na/clans/tournaments");
  });
});

describe("ROUTES.CALENDAR_MONTH", () => {
  test("hangs a month off its region's calendar, EU at the region-less address", () => {
    assert.equal(ROUTES.CALENDAR_MONTH(Region.EU, { year: 2026, month: 12 }), "/calendar/2026/12");
    assert.equal(
      ROUTES.CALENDAR_MONTH(Region.NA, { year: 2026, month: 12 }),
      "/na/calendar/2026/12",
    );
  });

  test("writes the month on two digits, the one spelling the page serves", () => {
    assert.equal(ROUTES.CALENDAR_MONTH(Region.ASIA, { year: 2027, month: 1 }), "/asia/calendar/2027/01");
  });
});
