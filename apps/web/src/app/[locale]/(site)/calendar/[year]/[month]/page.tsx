import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CalendarMonthOutcome, resolveCalendarMonthPage } from "@unicum.gg/shared";
import { Region } from "@unicum.gg/wargaming";
import { calendarMonthMetadata } from "@/app/[locale]/(site)/[region]/calendar/[year]/[month]/page";
import { CalendarMonthView } from "@/components/calendar/month-page";
import { withDictionaries } from "@/components/dictionaries";
import ROUTES from "@/constants/routes";
import { localizePath } from "@/lib/translations";

// EU shortcut: /calendar/2026/12 renders the same page as /eu/calendar/2026/12,
// on the same window and with the same rules (see the regional route).
export const dynamic = "force-static";
export const revalidate = 600;

export function generateStaticParams() {
  return [];
}

type Params = Promise<{ locale: string; year: string; month: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, year, month } = await params;
  const resolved = resolveCalendarMonthPage(year, month, new Date());
  if (resolved.outcome !== CalendarMonthOutcome.Page) return {};
  return calendarMonthMetadata(Region.EU, locale, resolved.month);
}

async function CalendarMonthPageEU({ params }: { params: Params }) {
  const { locale, year, month } = await params;
  const resolved = resolveCalendarMonthPage(year, month, new Date());
  if (resolved.outcome === CalendarMonthOutcome.NotFound) notFound();
  if (resolved.outcome === CalendarMonthOutcome.Redirect) {
    permanentRedirect(localizePath(ROUTES.CALENDAR_MONTH(Region.EU, resolved.month), locale));
  }
  return <CalendarMonthView locale={locale} region={Region.EU} month={resolved.month} />;
}

export default withDictionaries("[locale]/(site)/calendar/[year]/[month]", CalendarMonthPageEU);
