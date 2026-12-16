import { REGIONAL_PAGES, REGIONLESS_PAGES } from "@/proxy-routes.generated";
import { REGIONS } from "@unicum.gg/wargaming";

/**
 * A route pattern as the model reads it: `{name}` for a value to fill in.
 * Null for the ones it cannot fill: a tab or a comparison whose values no
 * tool names (`[view]`, `[...rest]`), and the `page/[n]` routes, which are
 * internal (a page of a board is `?page=N` on the section's own path).
 */
function readable(pattern: string): string | null {
  if (/\[view\]|\[\.\.\.|\/page\/\[n\]/.test(pattern)) return null;
  return pattern.replace(/\[([^\]]+)\]/g, "{$1}");
}

/**
 * `site_index`'s answer: every page of the site, as path patterns, generated
 * from the same route lists the proxy serves from, so a page that exists is
 * listed and nothing else is.
 *
 * It read `llms.txt` first, which is the API reference (34 KB of endpoint
 * descriptions) and lists no page at all: a model read an endpoint named
 * `/docs/tanks/get-region-tanks-spotlight` there and linked the reader to a
 * page `/tanks/spotlight` that does not exist. The API is already the tools.
 */
export function siteIndex(): string {
  const regional = new Set(REGIONAL_PAGES.map(readable).filter((p): p is string => p !== null));
  const lines = [...regional].map((p) => (p === "/" ? "/{region}" : `/{region}${p}`));
  const regionless = REGIONLESS_PAGES.map(readable).filter(
    (p): p is string => p !== null && p !== "/" && !regional.has(p),
  );
  return [
    "# unicum.gg pages",
    "",
    `Every page of the site, as a path pattern. {region} is the server (${REGIONS.join(", ")}). Fill every {braces} with a real value taken from a tool result: a vehicle or map {slug}, a {nickname}, a clan {tag}. A page not listed here does not exist, and neither /api nor /docs is a page.`,
    "",
    "## Pages on a server",
    "",
    ...lines.map((p) => `- ${p}`),
    "",
    "## Pages without a server",
    "",
    ...regionless.map((p) => `- ${p}`),
    "",
  ].join("\n");
}
