import { generateSitemapXml } from "@onruntime/next-sitemap";
import { readPortalCalendar } from "@unicum.gg/core/portal-events";
import { calendarMonthBounds, calendarMonthsWithEntries } from "@unicum.gg/shared";
import { REGIONS } from "@unicum.gg/wargaming";
import ROUTES from "@/constants/routes";
import { createLocalizedSitemapEntry } from "@/services/sitemap";

export const dynamic = "force-static";
export const revalidate = 3600;

/**
 * The calendar's month pages (`/calendar/2026/12`), every region. `/calendar`
 * itself is a section and is in the section sitemap; a month is listed only
 * when it holds an entry, since an empty one carries `noindex` and submitting
 * it would spend crawl budget on a page we ask not to be indexed.
 *
 * Read in English alone: only the dates decide which months hold something,
 * and the other languages are most of the payload.
 */
export async function GET() {
  const now = new Date();
  const perRegion = await Promise.all(
    REGIONS.map(async (region) => ({
      region,
      months: calendarMonthsWithEntries((await readPortalCalendar(region, ["en"])).entries, now),
    })),
  );
  const entries = perRegion.flatMap(({ region, months }) =>
    months.map((month) => {
      // A month is last modified when it ends, or now while it is running.
      const end = calendarMonthBounds(month).end;
      return createLocalizedSitemapEntry(ROUTES.CALENDAR_MONTH(region, month), {
        lastModified: end < now ? end : now,
      });
    }),
  );
  return new Response(generateSitemapXml(entries), {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "s-maxage=3600, stale-while-revalidate",
    },
  });
}
