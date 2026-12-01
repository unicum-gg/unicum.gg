// Generates `src/proxy-routes.generated.ts`: the app-router path patterns of
// every public page, split by whether they carry a `[region]` segment.
//
// `proxy.ts` uses the two lists to answer one question without hardcoding a
// thing: "does this region-less URL match a real page, and would it match one
// if a region were prepended?" That is exactly the case of `/players/Straik`,
// which has no route of its own (player and clan pages live only under
// `/[region]`) while `/eu/players/Straik` does. Deriving it from the filesystem
// means a new section, or a new region-less shortcut, changes the proxy's
// behaviour by existing, with no list to keep in sync.
import { readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const appRoot = join(webRoot, "src", "app");
const outFile = join(webRoot, "src", "proxy-routes.generated.ts");
// Read by `config/cache-handler.js`, which is CommonJS loaded by the Next
// config and cannot import the TypeScript list above. JSON rather than a second
// `.ts` for that reason alone, and generated from the same walk so the two can
// never describe different route trees.
const sectionsFile = join(webRoot, "config", "isr-section-routes.generated.json");

const REGION_SEGMENT = "[region]";
const LOCALE_SEGMENT = "[locale]";
const PAGE_SEGMENT = "page";
const PAGE_NUMBER_SEGMENT = "[n]";

function filesNamed(dir: string, name: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...filesNamed(full, name));
    else if (entry.name === name) out.push(full);
  }
  return out;
}

const urlSegments = (file: string): string[] =>
  relative(appRoot, dirname(file))
    .split(sep)
    // Route groups (`(site)`) are organisational only: they never appear in a URL.
    .filter((s) => s && !s.startsWith("("));

/**
 * A route the proxy rewrites onto rather than one a reader can ask for.
 *
 * `__unserved` is the only one today: it exists so the capability gate has a
 * static segment to send a section the region does not serve, and it answers
 * 404 by construction. Listed, it would be published in the sitemap and
 * crossed with every region, which is a URL submitted on purpose to be a 404.
 * The `__` prefix is the marker, so a second one needs no change here.
 */
const internal = (segments: string[]): boolean =>
  segments.some((s) => s.startsWith("__"));

/** Whether a route lives under the localized tree at all. */
const localized = (segments: string[]): boolean =>
  segments[0] === LOCALE_SEGMENT;

/** The path a reader types: the locale prefix is added by the proxy, not by the
 * route, so the patterns are compared against a URL that has none. */
const withoutLocale = (segments: string[]): string[] =>
  segments.filter((s) => s !== LOCALE_SEGMENT);

const regional = new Set<string>();
const regionless = new Set<string>();
// Region-less route handlers (`/sitemap.xml`, `/maps/sitemap.xml`, `/llms.txt`).
// They are not pages and must never be region-redirected, yet a sibling
// `[slug]` pattern would happily match them, which is how `/maps/sitemap.xml`
// briefly became a redirect the day `/maps/[slug]` lost its region-less page.
const handlers = new Set<string>();
// Handlers that live OUTSIDE the localized tree (`/robots.txt`, `/sitemap.xml`,
// `/llms.txt`). They have no locale to be rewritten into: prefixing one would
// point at a route that does not exist.
const rootHandlers = new Set<string>();
// Pages that live OUTSIDE `app/[locale]` and are therefore served at one address
// in one language (`/docs`, generated from the OpenAPI document).
const unlocalized = new Set<string>();
// Sections with a `page/[n]` route under them, keyed by the section itself and
// keeping their `[region]` segment, so `proxy.ts` can ask "does a route serve
// page N of this path?" of one list whether or not the URL names a region.
// Derived like everything else here: a section becomes paginated by growing the
// folder, and the proxy starts rewriting its `?page=` the same day.
const paginated = new Set<string>();

for (const file of filesNamed(appRoot, "route.ts").sort()) {
  const raw = urlSegments(file);
  if (raw[0] === "api") continue;
  if (!localized(raw)) {
    rootHandlers.add(`/${raw.join("/")}`);
    continue;
  }
  // Regional handlers are already at their destination.
  const segments = withoutLocale(raw);
  if (segments.includes(REGION_SEGMENT)) continue;
  handlers.add(`/${segments.join("/")}`);
}

for (const file of filesNamed(appRoot, "page.tsx").sort()) {
  const raw = urlSegments(file);
  if (internal(raw)) continue;
  if (!localized(raw)) {
    unlocalized.add(`/${raw.join("/")}`);
    continue;
  }
  const segments = withoutLocale(raw);
  if (
    segments.at(-1) === PAGE_NUMBER_SEGMENT &&
    segments.at(-2) === PAGE_SEGMENT
  ) {
    paginated.add(`/${segments.join("/")}`);
  }
  if (segments.includes(REGION_SEGMENT)) {
    // Compared against a region-less path, so drop the region segment itself.
    regional.add(`/${segments.filter((s) => s !== REGION_SEGMENT).join("/")}`);
  } else {
    regionless.add(`/${segments.join("/")}`);
  }
}

const list = (patterns: Set<string>): string =>
  [...patterns]
    .sort()
    .map((pattern) => `  ${JSON.stringify(pattern)},`)
    .join("\n");

const body = `// Generated by scripts/generate-page-routes.ts (postinstall/predev/prebuild).
// Do not edit.
//
// Page path patterns, with the \`[locale]\` segment stripped everywhere and the
// \`[region]\` one stripped from the regional entries, so both lists are directly
// comparable to the bare URL a reader types. See \`proxy.ts\`, which redirects a
// URL that only the regional list can serve.

/** Pages reachable without a region (\`/players\`, \`/tanks/[slug]\`). */
export const REGIONLESS_PAGES: readonly string[] = [
${list(regionless)}
];

/** Pages that exist under \`/[region]\`, region segment removed. */
export const REGIONAL_PAGES: readonly string[] = [
${list(regional)}
];

/** Region-less route handlers (sitemaps, text files). Never redirected: they
 * are not pages, and a sibling \`[slug]\` page pattern would otherwise match. */
export const REGIONLESS_HANDLERS: readonly string[] = [
${list(handlers)}
];

/** Handlers outside the localized tree. Served exactly as asked for: no locale
 * prefix to add, no region to redirect to. */
export const ROOT_HANDLERS: readonly string[] = [
${list(rootHandlers)}
];

/** Pages outside the localized tree: one address, one language. \`proxy.ts\`
 * serves them as asked and sends a prefixed variant back to the bare path, and
 * \`components/link\` leaves their hrefs alone. */
export const UNLOCALIZED_PAGES: readonly string[] = [
${list(unlocalized)}
];

/** The \`page/[n]\` routes, region segment kept, so a path carrying a region and
 * one that does not are both answered by the same list. \`proxy.ts\` rewrites a
 * section's \`?page=\` onto the matching one and sends the path itself back to
 * the query form, so a page of a list has exactly one public address. */
export const PAGINATED_PAGES: readonly string[] = [
${list(paginated)}
];
`;

writeFileSync(outFile, body);

// The pages a reader NAVIGATES BETWEEN, which is every page whose address is
// fixed once the region is chosen.
//
// They are a bounded population and the rest of the site is not: a page
// carrying a `[nickname]`, a `[tag]` or a `[slug]` is one of millions, and the
// ISR store measured 2,650 of its 2,761 entries holding exactly those, in 36
// languages, with the leaderboards themselves down to a single entry and
// `/clans`, `/maps` and `/players/onslaught` at none at all. One LRU cannot
// serve both populations: whatever a crawler walks is always the more recently
// used, so the handful of pages a reader clicks between is always what gets
// evicted, and every click then pays a full re-render at the origin (measured
// 532 ms to 3,572 ms).
//
// `[n]` and `[language]` are deliberately NOT treated as bounded here even
// though they enumerate: six `lang` patterns across 36 languages, 36 locales
// and 3 regions is 23,000 pages, which is larger than the store and would put
// this list back in the same position as the long tail it exists to be
// protected from. A deeper page and a language view take their chances with
// everything else.
const sectionPatterns = [
  ...new Set([...regionless, ...regional]),
]
  .filter((pattern) => {
    const dynamic = pattern.match(/\[[^\]]+\]/g) ?? [];
    return dynamic.every((segment) => segment === REGION_SEGMENT);
  })
  .sort();
writeFileSync(sectionsFile, `${JSON.stringify(sectionPatterns, null, 2)}\n`);
console.log(
  `[page-routes] ${regionless.size} region-less + ${regional.size} regional + ${unlocalized.size} unlocalized page(s), ${paginated.size} paginated, ${rootHandlers.size} root handler(s) → ${relative(webRoot, outFile)}`,
);
console.log(
  `[page-routes] ${sectionPatterns.length} section page(s) the ISR cache protects → ${relative(webRoot, sectionsFile)}`,
);
