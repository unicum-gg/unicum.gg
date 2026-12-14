import { generateSitemapIndexXml } from "@onruntime/next-sitemap";
import {
  getSitemapCount,
  getSitemapCounts,
  sectionPaths,
  sitemapConfig,
  URLS_PER_SITEMAP,
} from "@/services/sitemap";
import { REGIONS } from "@unicum.gg/wargaming";

// Static-first, stale-while-revalidate on a 1h window. The pre-built XML
// serves every hit instantly; the first hit after 1h triggers a background
// rebuild so the next hit gets fresher counts. The rebuild is cheap (three
// COUNT(*) queries) but daily-ish freshness is plenty for a sitemap.
export const revalidate = 3600;

export async function GET() {
  const additionalSitemaps: (string | { pattern: string; count: number })[] = [
    // Languages live in a single non-paginated sub-sitemap: total entry
    // count is small (one URL per declared language per region) and
    // depends on `getAvailableLanguages` at request time so the list
    // tracks reality instead of a hardcoded constant.
    "/clans/lang/sitemap.xml",
    // Mirror for the players language landings. See
    // `src/app/players/lang/sitemap.xml/route.ts`.
    "/players/lang/sitemap.xml",
    // Maps section (landing + every map detail, all regions) in one small
    // non-paginated sub-sitemap. See `src/app/(site)/maps/sitemap.xml`.
    "/maps/sitemap.xml",
    // API reference. Route auto-discovery cannot see it: `/docs/[[...slug]]` is
    // a catch-all whose tree comes from the OpenAPI document.
    "/docs/sitemap.xml",
    // Glossary: index, section hubs and every term. Region-less, so it is one
    // small file rather than three. See `src/app/(site)/glossary/sitemap.xml`.
    "/glossary/sitemap.xml",
    // One page per mod whose hub page has an approved version.
    "/mods/sitemap.xml",
  ];
  try {
    const counts = await getSitemapCounts();
    additionalSitemaps.push(
      ...REGIONS.flatMap((region) => [
        {
          pattern: `/${region}/clans/sitemap-{id}.xml`,
          count: getSitemapCount(counts[region].clans, URLS_PER_SITEMAP),
        },
        {
          pattern: `/${region}/players/sitemap-{id}.xml`,
          count: getSitemapCount(counts[region].players, URLS_PER_SITEMAP),
        },
        {
          pattern: `/${region}/tanks/sitemap-{id}.xml`,
          count: getSitemapCount(counts[region].tanks, URLS_PER_SITEMAP),
        },
        // Every mirrored tournament. The biggest stream of the three regions
        // combined (NA alone runs to thousands), and pages nothing else links
        // to in bulk, so leaving them out kept them undiscoverable.
        {
          pattern: `/${region}/tournaments/sitemap-{id}.xml`,
          count: getSitemapCount(counts[region].tournaments, URLS_PER_SITEMAP),
        },
      ]),
    );
  } catch (err) {
    console.warn("[sitemap] counts failed, falling back to empty:", err);
  }

  return new Response(
    generateSitemapIndexXml(
      sitemapConfig.baseUrl,
      getSitemapCount(sectionPaths().length),
      { additionalSitemaps },
    ),
    { headers: { "Content-Type": "application/xml" } },
  );
}
