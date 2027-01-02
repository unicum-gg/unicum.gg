import {
  compareCalendarMonths,
  servedCalendarMonths,
  type CalendarMonth,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import Link from "@/components/link";
import { Panel, PanelContent, PanelHeader, PanelTitle } from "@/components/panel";
import ROUTES from "@/constants/routes";
import { getTranslation } from "@/lib/translations.server";
import { cn } from "@/lib/utils";

/**
 * Every month with a page, a row per year, newest first.
 *
 * Server-rendered links on purpose: the calendar's month view switches client
 * side and opens on the list, so without this panel no month page would be
 * linked from anywhere a crawler reads, and a page nothing links to is a page
 * the sitemap alone has to vouch for.
 */
export async function CalendarArchive({
  region,
  locale,
  renderedAt,
  current,
}: {
  region: Region;
  locale: string;
  renderedAt: Date;
  /** The month the page is about, drawn as the one being read. */
  current?: CalendarMonth;
}) {
  const { t } = await getTranslation("components/calendar/archive", locale);
  const monthName = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const byYear = new Map<number, CalendarMonth[]>();
  for (const month of servedCalendarMonths(renderedAt)) {
    byYear.set(month.year, [...(byYear.get(month.year) ?? []), month]);
  }
  const years = [...byYear.entries()].sort(([a], [b]) => b - a);

  return (
    <Panel>
      <PanelHeader>
        <PanelTitle>{t("title")}</PanelTitle>
      </PanelHeader>
      <PanelContent className="flex flex-col gap-3 px-4 py-4">
        {years.map(([year, months]) => (
          <div key={year} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="w-14 shrink-0 text-sm font-semibold tabular-nums">{year}</div>
            <ul className="flex flex-wrap gap-1.5">
              {months.map((month) => {
                const reading = current !== undefined && compareCalendarMonths(month, current) === 0;
                return (
                  <li key={month.month}>
                    <Link
                      href={ROUTES.CALENDAR_MONTH(region, month)}
                      aria-current={reading ? "page" : undefined}
                      className={cn(
                        "inline-block min-w-12 rounded-md border border-fd-border px-2 py-1 text-center text-sm capitalize",
                        reading
                          ? "border-brand bg-brand text-white"
                          : "text-fd-muted-foreground hover:bg-fd-secondary hover:text-fd-foreground",
                      )}
                    >
                      {monthName.format(new Date(Date.UTC(month.year, month.month - 1, 1)))}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </PanelContent>
    </Panel>
  );
}
