import { generateSitemapXml } from "@onruntime/next-sitemap";
import { and, asc, eq, gte } from "drizzle-orm";
import ROUTES from "@/constants/routes";
import { db } from "@unicum.gg/core/db";
import { clansByRegion } from "@unicum.gg/shared";
import {
  createLocalizedSitemapEntry,
  URLS_PER_SITEMAP,
} from "@/services/sitemap";
import { SitemapStream, getSitemapCursors } from "@/services/sitemap/cursors";
import { isRegion } from "@unicum.gg/wargaming";

// Dynamic, not `force-static`, and the one reason is its size: with the
// `hreflang` alternates every URL carries 36 more lines, so a file runs to
// ~18 MB. A static route is held in the ISR cache, which here is a 2 GiB Redis
// running `allkeys-lru`, and the entity streams together would be several GB of
// it, evicting the pages and the Wargaming payloads that share the store. The
// CDN caches the bytes instead, on the header below.
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ region: string; id: string }> },
) {
  const { region, id } = await params;
  if (!isRegion(region)) {
    return new Response("Invalid region", { status: 404 });
  }
  const sitemapId = parseInt(id, 10);
  if (Number.isNaN(sitemapId) || sitemapId < 0) {
    return new Response("Invalid sitemap ID", { status: 400 });
  }

  // Where this page starts; see `getSitemapCursors`.
  const cursors = await getSitemapCursors(region, SitemapStream.Clans);
  const from = cursors[sitemapId];
  if (from === undefined) {
    return new Response("Sitemap not found", { status: 404 });
  }

  const clans = clansByRegion[region];
  const rows = await db
    .select({
      tag: clans.tag,
      lastRefreshedAt: clans.lastRefreshedAt,
    })
    .from(clans)
    // Live clans only. A disbanded clan keeps its page as an archive, reachable
    // by every link that already points at it, but it is not submitted for
    // indexing: it describes a clan that no longer exists, and its tag may
    // since have been taken by one that does. The index's own count applies the
    // same filter, or it would advertise pages this route 404s.
    .where(and(eq(clans.isDisbanded, false), gte(clans.id, from)))
    .orderBy(asc(clans.id))
    .limit(URLS_PER_SITEMAP);

  if (rows.length === 0) {
    return new Response("Sitemap not found", { status: 404 });
  }

  const entries = rows.map((row) =>
    createLocalizedSitemapEntry(ROUTES.CLAN(region, row.tag), {
      lastModified: row.lastRefreshedAt ?? undefined,
    }),
  );

  return new Response(generateSitemapXml(entries), {
    headers: {
      "Content-Type": "application/xml",
      // A day, not an hour, and it is the CDN's copy that decides how often
      // this runs now: paging with OFFSET into the clan table and rendering
      // ~18 MB is not something a crawler hit should pay for, and a clan that
      // appears in the sitemap a day late loses nothing.
      "Cache-Control": "s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
