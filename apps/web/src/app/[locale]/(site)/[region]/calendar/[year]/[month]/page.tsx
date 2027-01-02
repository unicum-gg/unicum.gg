import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  calendarMonthHighlights,
  CalendarMonthOutcome,
  resolveCalendarMonthPage,
  type CalendarMonth,
} from "@unicum.gg/shared";
import { isRegion, Region, REGION_LABEL, type ServedRegion } from "@unicum.gg/wargaming";
import {
  CalendarMonthView,
  calendarMonthLabel,
  loadCalendarMonth,
} from "@/components/calendar/month-page";
import { withDictionaries } from "@/components/dictionaries";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { localizePath } from "@/lib/translations";
import { getTranslation } from "@/lib/translations.server";

// One month of the calendar, at `/<region>/calendar/<year>/<month>`.
//
// ISR on the calendar's own window. A past month no longer moves, but a
// revalidation of it costs one indexed read, so one window for every month
// keeps the current one fresh without a second setting to keep in step.
// Nothing is prerendered at build: the pages fill the cache as they are asked
// for. `dynamicParams` is deliberately left alone (see the maps battle-type
// routes: with our own cache handler, turning it off answers a permanent 404).
export const dynamic = "force-static";
export const revalidate = 600;

export function generateStaticParams() {
  return [];
}

/** How many entries a month's description names before "and every sale...". */
const HIGHLIGHTS = 3;

export async function calendarMonthMetadata(
  region: ServedRegion,
  locale: string,
  month: CalendarMonth,
): Promise<Metadata> {
  const [{ t }, calendar] = await Promise.all([
    getTranslation("app/calendar/page", locale),
    loadCalendarMonth(region, locale, month),
  ]);
  const label = REGION_LABEL[region];
  const monthLabel = calendarMonthLabel(month, locale);
  const highlights = calendarMonthHighlights(calendar.entries, locale, HIGHLIGHTS);
  return constructMetadata({
    locale,
    title: t("month-title", { month: monthLabel, region: label }),
    description:
      highlights.length > 0
        ? t("month-description", {
            month: monthLabel,
            region: label,
            highlights: highlights.join(", "),
          })
        : t("month-description-empty", { month: monthLabel, region: label }),
    ogTitle: t("og-title"),
    ogSubtitle: t("month-og-subtitle", { month: monthLabel, region: label }),
    canonical: ROUTES.CALENDAR_MONTH(region, month),
    // A month with nothing in it keeps its page, so the chain of months never
    // breaks, but has nothing to say to a search engine.
    noIndex: calendar.entries.length === 0,
  });
}

type Params = Promise<{ locale: string; region: string; year: string; month: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, region, year, month } = await params;
  if (!isRegion(region)) return {};
  const resolved = resolveCalendarMonthPage(year, month, new Date());
  if (resolved.outcome !== CalendarMonthOutcome.Page) return {};
  return calendarMonthMetadata(region, locale, resolved.month);
}

async function CalendarMonthPage({ params }: { params: Params }) {
  const { locale, region, year, month } = await params;
  if (!isRegion(region)) notFound();
  const resolved = resolveCalendarMonthPage(year, month, new Date());
  if (resolved.outcome === CalendarMonthOutcome.NotFound) notFound();
  // EU reads at the region-less address, like the calendar itself, and a month
  // has one spelling: anything else is sent to the page that has it.
  if (resolved.outcome === CalendarMonthOutcome.Redirect || region === Region.EU) {
    permanentRedirect(localizePath(ROUTES.CALENDAR_MONTH(region, resolved.month), locale));
  }
  return <CalendarMonthView locale={locale} region={region} month={resolved.month} />;
}

export default withDictionaries("[locale]/(site)/[region]/calendar/[year]/[month]", CalendarMonthPage);
