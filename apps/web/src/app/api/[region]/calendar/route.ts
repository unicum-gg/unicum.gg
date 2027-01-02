import {
  DEFAULT_CALENDAR_LANGUAGE,
  calendarLanguageCodes,
  overlapsCalendarMonth,
  parseCalendarMonthKey,
} from "@unicum.gg/shared";
import { isRegion } from "@unicum.gg/wargaming";
import { readPortalCalendar } from "@unicum.gg/core/portal-events";
import { jsonResponse } from "@/services/openapi/json-response";
import { contentLanguage, requestedLanguage } from "@/services/openapi/locale";
import { measured } from "@/services/perf";
import { CalendarResponse } from "./schema.api";

/**
 * Official calendar
 * @description Every entry of the region's official World of Tanks calendar, or of one month of it with `month`: events, tournaments, livestreams, Battle Pass seasons, updates and specials, from the portal home page's calendar (captured hourly, since Wargaming shows the current week only) and the monthly "WoT Monthly" articles (since March 2025). An entry both carry is returned once. Dates are ISO 8601 strings.
 * @pathParams regionParams
 * @queryParams calendarQuery
 * @response CalendarResponse
 * @openapi
 * @tag Calendar
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/calendar", () => GET__perf(...args));
}
async function GET__perf(
  req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  // One month, when asked for: what the calendar's month pages are read from.
  const monthParam = new URL(req.url).searchParams.get("month");
  const month = monthParam === null ? null : parseCalendarMonthKey(monthParam);
  if (monthParam !== null && month === null) {
    return Response.json({ error: "invalid_month" }, { status: 400 });
  }
  // An entry carries its title and its text in every language its portal
  // publishes, eleven of them on Europe, and nothing renders more than one. So
  // a caller who names a language is served the codes that can stand for it
  // plus English, and one who names none still gets all of them.
  const asked = requestedLanguage(req);
  const languages = asked ? calendarLanguageCodes(asked) : undefined;
  const full = await readPortalCalendar(region, languages);
  const calendar = month
    ? {
        ...full,
        entries: full.entries.filter((entry) =>
          overlapsCalendarMonth(entry.start, entry.end, month),
        ),
      }
    : full;
  // Which language was really served is a property of the ANSWER rather than of
  // the request: a portal publishes the calendar in its own languages and the
  // other realms publish fewer, so Asia answers English to a French caller.
  // Read off the entries rather than from a list of ours, because the list is
  // Wargaming's and it moves.
  const wanted = (languages ?? []).filter((code) => code !== DEFAULT_CALENDAR_LANGUAGE);
  const served =
    asked && calendar.entries.some((entry) => wanted.some((code) => entry.titles[code]))
      ? asked
      : DEFAULT_CALENDAR_LANGUAGE;
  return jsonResponse(
    CalendarResponse,
    calendar,
    contentLanguage(served, {
      // The capture writes once an hour, so ten minutes is fresh enough for any
      // caller and costs the database nothing.
      headers: { "cache-control": "public, max-age=600" },
    }),
  );
}
