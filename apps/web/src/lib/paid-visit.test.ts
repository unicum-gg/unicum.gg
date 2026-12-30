import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { CLICK_IDS, hasClickId, isPlayerProfile } from "./paid-visit";
import { REGIONAL_PAGES } from "@/proxy-routes.generated";

describe("isPlayerProfile", () => {
  test("a profile is one player's page under a region", () => {
    assert.equal(isPlayerProfile("/eu/players/Straik"), true);
    assert.equal(isPlayerProfile("/na/players/Animal"), true);
    assert.equal(isPlayerProfile("/asia/players/__Raz"), true);
  });

  test("a view of a profile still counts, since the visitor opened it", () => {
    // The pair this feeds asks whether a paid visit looked a player up, and a
    // reader who landed on the battles tab of a profile did exactly that.
    assert.equal(isPlayerProfile("/eu/players/Straik/battles"), true);
    assert.equal(isPlayerProfile("/eu/players/Straik/tanks/is-7"), true);
  });

  test("the board itself is not a profile", () => {
    assert.equal(isPlayerProfile("/eu/players"), false);
  });

  test("every section under /players/ is read as a section, not a nickname", () => {
    // Derived from the generated patterns rather than listed, so a section
    // added tomorrow is covered here the day it exists. That is the failure
    // this guards: a new section reading as a profile would inflate the one
    // number the campaign is judged on.
    const sections = REGIONAL_PAGES.filter((p) => p.startsWith("/players/"))
      .map((p) => p.split("/")[2])
      .filter((segment) => segment !== "[nickname]");
    assert.ok(sections.length > 0, "the generated patterns name no section");
    for (const section of new Set(sections)) {
      assert.equal(
        isPlayerProfile(`/eu/players/${section}`),
        false,
        `/eu/players/${section} read as a profile`,
      );
    }
  });

  test("a path carrying no region is not a profile, since every profile carries one", () => {
    // `/players` is region-less (it is Europe's board) but `/players/<nick>` is
    // not a route: a profile is always `/{region}/players/<nick>`.
    assert.equal(isPlayerProfile("/players/Straik"), false);
    assert.equal(isPlayerProfile("/fr/players/Straik"), false);
  });

  test("another section is not a profile however deep it goes", () => {
    assert.equal(isPlayerProfile("/eu/clans/FAME"), false);
    assert.equal(isPlayerProfile("/eu/tanks/is-7"), false);
    assert.equal(isPlayerProfile("/"), false);
    assert.equal(isPlayerProfile(""), false);
  });
});

describe("hasClickId", () => {
  test("the three ids Google uses are all read", () => {
    // `gbraid` and `wbraid` arrive where third-party cookies are not available,
    // iOS above all, so reading `gclid` alone undercounts phone traffic.
    assert.deepEqual(CLICK_IDS, ["gclid", "gbraid", "wbraid"]);
    for (const id of CLICK_IDS) {
      assert.equal(hasClickId(`?${id}=abc123`), true, `${id} not read`);
    }
  });

  test("a visit carrying none of them is not a paid one", () => {
    assert.equal(hasClickId(""), false);
    assert.equal(hasClickId("?utm_source=twitch&utm_campaign=remi"), false);
  });

  test("an empty value is not a click", () => {
    // Google never sends one, but a stripped link can: counting it would add a
    // paid arrival that nobody paid for.
    assert.equal(hasClickId("?gclid="), false);
  });
});
