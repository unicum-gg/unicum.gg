import { generateSitemapIndexXml } from "@onruntime/next-sitemap";
import {
  getSitemapCount,
  getTankSitemapCounts,
  sectionPaths,
  sitemapConfig,
  URLS_PER_SITEMAP,
} from "@/services/sitemap";
import { SitemapStream, getSitemapCursors } from "@/services/sitemap/cursors";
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
    // The calendar's month pages, every region, the months holding an entry.
    "/calendar/sitemap.xml",
  ];
  try {
    // The database streams page by cursor, so the length of a stream's cursor
    // list is both where each of its files starts and how many there are: the
    // index cannot advertise a file the route has nothing to answer with, which
    // a separate COUNT(*) could and did (it floored at one, so a region serving
    // none of a section still offered a file that 404s). Tanks come from the
    // bounded catalogue and are counted from it.
    const [tanks, ...streams] = await Promise.all([
      getTankSitemapCounts(),
      ...REGIONS.flatMap((region) =>
        [
          SitemapStream.Clans,
          SitemapStream.Players,
          SitemapStream.Tournaments,
        ].map(async (stream) => ({
          // Every mirrored tournament is in there too. The biggest stream of
          // the regions combined (NA alone runs to thousands), and pages
          // nothing else links to in bulk, so leaving them out kept them
          // undiscoverable.
          pattern: `/${region}/${stream}/sitemap-{id}.xml`,
          count: (await getSitemapCursors(region, stream)).length,
        })),
      ),
    ]);
    additionalSitemaps.push(
      ...streams.filter((s) => s.count > 0),
      ...REGIONS.filter((region) => tanks[region] > 0).map((region) => ({
        pattern: `/${region}/tanks/sitemap-{id}.xml`,
        count: getSitemapCount(tanks[region], URLS_PER_SITEMAP),
      })),
    );
  } catch (err) {
    console.warn("[sitemap] stream counts failed, falling back to empty:", err);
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
