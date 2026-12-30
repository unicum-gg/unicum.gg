import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { matchesAnyRoute } from "./route-match";
import {
  PAGINATED_PAGES,
  REGIONAL_PAGES,
  REGIONLESS_HANDLERS,
  REGIONLESS_PAGES,
  ROOT_HANDLERS,
  UNLOCALIZED_PAGES,
} from "@/proxy-routes.generated";

describe("matchesAnyRoute", () => {
  test("matches static segments exactly", () => {
    assert.equal(matchesAnyRoute("/tanks", ["/tanks"]), true);
    assert.equal(matchesAnyRoute("/tanks/", ["/tanks"]), true);
    assert.equal(matchesAnyRoute("/tank", ["/tanks"]), false);
    assert.equal(matchesAnyRoute("/tanks/is-7", ["/tanks"]), false);
  });

  test("a dynamic segment takes exactly one segment", () => {
    assert.equal(matchesAnyRoute("/tanks/is-7", ["/tanks/[slug]"]), true);
    assert.equal(matchesAnyRoute("/tanks", ["/tanks/[slug]"]), false);
    assert.equal(matchesAnyRoute("/tanks/is-7/marks", ["/tanks/[slug]"]), false);
  });

  test("a catch-all takes one segment or more", () => {
    assert.equal(matchesAnyRoute("/vs", ["/vs/[...rest]"]), false);
    assert.equal(matchesAnyRoute("/vs/a", ["/vs/[...rest]"]), true);
    assert.equal(matchesAnyRoute("/vs/a/b/c", ["/vs/[...rest]"]), true);
  });

  test("an optional catch-all takes zero segments or more", () => {
    assert.equal(matchesAnyRoute("/docs", ["/docs/[[...slug]]"]), true);
    assert.equal(matchesAnyRoute("/docs/a/b", ["/docs/[[...slug]]"]), true);
    assert.equal(matchesAnyRoute("/doc", ["/docs/[[...slug]]"]), false);
  });

  test("the root pattern matches the root alone", () => {
    assert.equal(matchesAnyRoute("/", ["/"]), true);
    assert.equal(matchesAnyRoute("/tanks", ["/"]), false);
  });
});

describe("the generated route lists the proxy reads", () => {
  test("every section with a page route serves ?page= in both forms", () => {
    // The sections the project doc lists as having `/page/[n]` routes, each in
    // its regional and region-less form.
    for (const section of [
      "/players",
      "/players/rampage",
      "/players/onslaught",
      "/players/marks",
      "/players/tanks",
      "/tanks/community",
      "/tanks/changes",
      "/maps/changes",
    ]) {
      assert.equal(matchesAnyRoute(`${section}/page/4`, PAGINATED_PAGES), true, section);
      assert.equal(matchesAnyRoute(`/na${section}/page/4`, PAGINATED_PAGES), true, section);
    }
  });

  test("entity tables and language landings have no page route", () => {
    for (const path of [
      "/players/Straik/page/2",
      "/eu/players/Straik/page/2",
      "/players/lang/fr/page/2",
      "/tanks/page/2",
      "/clans/page/2",
      "/players/page",
    ])
      assert.equal(matchesAnyRoute(path, PAGINATED_PAGES), false, path);
  });

  test("a paginated sitemap needs the proxy's mapping to reach its route", () => {
    assert.equal(matchesAnyRoute("/sitemap.xml", ROOT_HANDLERS), true);
    assert.equal(matchesAnyRoute("/sitemap.xml/3", ROOT_HANDLERS), true);
    assert.equal(matchesAnyRoute("/sitemap-3.xml", ROOT_HANDLERS), false);
  });

  test("plain-text root files are handlers, not pages", () => {
    for (const path of ["/robots.txt", "/llms.txt", "/llms-full.txt"])
      assert.equal(matchesAnyRoute(path, ROOT_HANDLERS), true, path);
  });

  test("the API docs live outside the locale tree", () => {
    assert.equal(matchesAnyRoute("/docs", UNLOCALIZED_PAGES), true);
    assert.equal(matchesAnyRoute("/docs/players", UNLOCALIZED_PAGES), true);
    assert.equal(matchesAnyRoute("/docs", REGIONLESS_PAGES), false);
  });

  test("a catalogue has a region-less page while an item only has its twin", () => {
    assert.equal(matchesAnyRoute("/tanks", REGIONLESS_PAGES), true);
    assert.equal(matchesAnyRoute("/tanks", REGIONAL_PAGES), true);
    assert.equal(matchesAnyRoute("/players/Straik", REGIONLESS_PAGES), false);
    assert.equal(matchesAnyRoute("/players/Straik", REGIONAL_PAGES), true);
  });

  test("a section sitemap is a handler, so it is never sent for a region", () => {
    assert.equal(matchesAnyRoute("/maps/sitemap.xml", REGIONLESS_HANDLERS), true);
  });
});
