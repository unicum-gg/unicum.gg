import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

/**
 * The proxy is the one file every page URL and every `/api/<region>` URL
 * passes through, so a regression here breaks the whole site rather than one
 * page, and nothing else notices until a reader does. Each row is a rule
 * AGENTS.md states, read back through the real function.
 *
 * Partner vanity URLs are left out on purpose: they fire a database write
 * behind a dynamic import, which has nothing to reach in a unit test.
 * `partnerDestination` is tested on its own in `@unicum.gg/core/partners`.
 */

type Expected =
  | { redirect: number; location: string }
  | { rewrite: string }
  | { status: 404; body: string }
  | { passThrough: true };

type Row = {
  url: string;
  headers?: Record<string, string>;
  expected: Expected;
  why: string;
};

const ORIGIN = "https://unicum.gg";

const ROWS: Row[] = [
  {
    url: "/eu/battles",
    expected: { rewrite: "/en/eu/battles" },
    why: "the replay catalogue pools every server, so /battles is not Europe's shortcut and /eu/battles is a view of its own rather than a redirect onto it",
  },
  {
    url: "/battles",
    headers: { cookie: "unicum.region=na" },
    expected: { rewrite: "/en/battles" },
    why: "a reader on another server stays on the pooled catalogue instead of being sent to their own region's twin",
  },
  {
    url: "/eu/players.md",
    expected: { redirect: 308, location: "/players.md" },
    why: "every other section's region-less address IS Europe's, and its Markdown twin is resolved onto it",
  },
  {
    url: "/eu/battles.md",
    expected: { rewrite: "/api/md/eu/battles" },
    why: "this one is not, so Europe's view of the pooled catalogue keeps its own Markdown twin instead of folding onto the pooled one",
  },
  {
    url: "/en/tanks",
    expected: { redirect: 308, location: "/tanks" },
    why: "English is served with no prefix, so /en/... folds onto its twin",
  },
  {
    url: "/en",
    expected: { redirect: 308, location: "/" },
    why: "the bare English prefix folds onto the root",
  },
  {
    url: "/tanks",
    expected: { rewrite: "/en/tanks" },
    why: "a prefix-less path is served by the [locale] tree as English",
  },
  {
    url: "/fr/tanks",
    expected: { rewrite: "/fr/tanks" },
    why: "a language prefix is kept and served",
  },
  {
    url: "/tanks",
    headers: { "accept-language": "fr-FR,fr;q=0.9" },
    expected: { redirect: 307, location: "/fr/tanks" },
    why: "Accept-Language sends a reader to their language, temporarily",
  },
  {
    url: "/tanks",
    headers: { cookie: "unicum.locale=de" },
    expected: { redirect: 307, location: "/de/tanks" },
    why: "the locale cookie the language menu writes wins",
  },
  {
    url: "/ru/eu/tanks",
    expected: { rewrite: "/ru/eu/tanks" },
    why: "ru is an interface language, so it is read before any region",
  },
  {
    url: "/eu/tanks",
    expected: { rewrite: "/en/eu/tanks" },
    why: "a region segment survives the locale resolution",
  },
  {
    url: "/players?page=4",
    expected: { rewrite: "/en/players/page/4?page=4" },
    why: "?page=N renders the page/[n] route so the HTML holds that page",
  },
  {
    url: "/fr/players?page=3",
    expected: { rewrite: "/fr/players/page/3?page=3" },
    why: "the page rewrite keeps the reader's language",
  },
  {
    url: "/eu/players?page=3",
    expected: { rewrite: "/en/eu/players/page/3?page=3" },
    why: "the page rewrite keeps the region",
  },
  {
    url: "/players?page=1",
    expected: { redirect: 308, location: "/players" },
    why: "page one is the section itself, one page one address",
  },
  {
    url: "/players?page=02",
    expected: { redirect: 308, location: "/players" },
    why: "a padded number is not the canonical address of any page",
  },
  {
    url: "/players?page=abc",
    expected: { redirect: 308, location: "/players" },
    why: "a page that is not a positive integer folds onto the section",
  },
  {
    url: "/players?page=1&tier=8",
    expected: { redirect: 308, location: "/players?tier=8" },
    why: "dropping ?page=1 keeps the other filters",
  },
  {
    url: "/players/page/2",
    expected: { redirect: 308, location: "/players?page=2" },
    why: "/page/N is internal, the public address is ?page=N",
  },
  {
    url: "/tanks?page=2",
    expected: { rewrite: "/en/tanks?page=2" },
    why: "a section with no page/[n] route keeps ?page as a client param",
  },
  {
    url: "/sitemap-3.xml",
    expected: { rewrite: "/sitemap.xml/3" },
    why: "App Router can only name the sitemap id as a folder",
  },
  {
    url: "/fr/sitemap-3.xml",
    expected: { redirect: 308, location: "/sitemap-3.xml" },
    why: "a sitemap is served at one address in one language",
  },
  {
    url: "/cn/players/onslaught",
    expected: { rewrite: "/en/__unserved" },
    why: "a section the region does not serve renders the site's not-found",
  },
  {
    url: "/cn/clans/onslaught",
    expected: { rewrite: "/en/__unserved" },
    why: "the clan Onslaught board once fell through to /clans and answered 200 on CN",
  },
  {
    url: "/api/cn/players/onslaught",
    expected: { status: 404, body: '{"error":"NOT_FOUND"}' },
    why: "an API call to an unserved section answers a 404 JSON body",
  },
  {
    url: "/cn/servers",
    expected: { rewrite: "/en/cn/servers" },
    why: "/servers reads player distributions, which CN serves",
  },
  {
    url: "/api/eu/players/top",
    expected: { passThrough: true },
    why: "a served API path goes through untouched",
  },
  {
    url: "/robots.txt",
    expected: { passThrough: true },
    why: "root handlers are not pages and carry no locale",
  },
  {
    url: "/docs",
    expected: { passThrough: true },
    why: "the API reference lives outside the [locale] tree",
  },
];

function describeResponse(res: Response | undefined) {
  return {
    status: res?.status,
    location: res?.headers.get("location") ?? null,
    rewrite: res?.headers.get("x-middleware-rewrite") ?? null,
  };
}

describe("proxy", () => {
  for (const row of ROWS) {
    const label = `${row.url}${row.headers ? ` ${JSON.stringify(row.headers)}` : ""}: ${row.why}`;
    test(label, async () => {
      const res = await proxy(
        new NextRequest(`${ORIGIN}${row.url}`, { headers: row.headers }),
      );
      const got = describeResponse(res);
      const expected = row.expected;
      if ("redirect" in expected) {
        assert.equal(got.status, expected.redirect);
        assert.equal(got.location, `${ORIGIN}${expected.location}`);
        assert.equal(got.rewrite, null);
      } else if ("rewrite" in expected) {
        assert.equal(got.location, null);
        assert.equal(got.rewrite, `${ORIGIN}${expected.rewrite}`);
      } else if ("passThrough" in expected) {
        assert.equal(got.location, null);
        assert.equal(got.rewrite, null);
        assert.notEqual(got.status, 404);
      } else {
        assert.equal(got.status, expected.status);
        assert.equal(await res?.text(), expected.body);
      }
    });
  }
});
