import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { PARTNER_BY_PATH, PARTNERS, partnerDestination } from "./index";

describe("partners", () => {
  test("every slug is reachable at its own path, once", () => {
    const slugs = PARTNERS.map((p) => p.slug);
    assert.equal(new Set(slugs).size, slugs.length);
    for (const partner of PARTNERS)
      assert.equal(PARTNER_BY_PATH.get(`/${partner.slug}`), partner);
  });

  test("a partner with no destination lands on their own player page", () => {
    const { pathname, utm } = partnerDestination({
      slug: "someone",
      region: "na",
      nickname: "Some_One",
    });
    assert.equal(pathname, "/na/players/Some_One");
    assert.deepEqual(utm, {
      utm_source: "twitch",
      utm_medium: "overlay",
      utm_campaign: "someone",
    });
  });

  test("a destination and a source override the defaults", () => {
    const { pathname, utm } = partnerDestination({
      slug: "someone-yt",
      region: "eu",
      nickname: "Some_One",
      destination: "/fr",
      source: "youtube",
      medium: "description",
    });
    assert.equal(pathname, "/fr");
    assert.deepEqual(utm, {
      utm_source: "youtube",
      utm_medium: "description",
      utm_campaign: "someone-yt",
    });
  });
});
