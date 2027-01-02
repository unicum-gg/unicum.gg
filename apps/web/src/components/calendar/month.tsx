"use client";

import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import {
  calendarMonthOf,
  calendarTitle,
  compareCalendarMonths,
  isCalendarMoment,
  isServedCalendarMonth,
  shiftCalendarMonth,
  type CalendarMonth as Month,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { type ReactNode, useMemo } from "react";
import Link from "@/components/link";
import { Panel, PanelContent, PanelHeader, PanelTitle } from "@/components/panel";
import { useDisplayZone } from "@/components/servers/use-display-zone";
import type { DisplayZone } from "@/components/servers/format";
import { Button } from "@/components/ui/button";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { entryAccent, type CalendarEntry } from "./entry-card";
import { dayKey, formatMonth, formatWeekday } from "./format";

/** A wall-clock date in the zone the grid is drawn in, `month` counted from 1
 * like `CalendarMonth`. */
function zonedDate(year: number, month: number, day: number, zone: DisplayZone): Date {
  return zone === "UTC"
    ? new Date(Date.UTC(year, month - 1, day))
    : new Date(year, month - 1, day);
}

function monthOf(at: Date, zone: DisplayZone): Month {
  return zone === "UTC"
    ? calendarMonthOf(at)
    : { year: at.getFullYear(), month: at.getMonth() + 1 };
}

/** Six Monday-first weeks covering the month, as day keys and day numbers. */
function gridDays(
  { year, month }: Month,
  zone: DisplayZone,
): { key: string; day: number; inMonth: boolean; date: Date }[] {
  const first = zonedDate(year, month, 1, zone);
  const weekday = (zone === "UTC" ? first.getUTCDay() : first.getDay()) || 7;
  return Array.from({ length: 42 }, (_, i) => {
    const date = zonedDate(year, month, 2 - weekday + i, zone);
    const inMonth = (zone === "UTC" ? date.getUTCMonth() : date.getMonth()) === month - 1;
    const day = zone === "UTC" ? date.getUTCDate() : date.getDate();
    return { key: dayKey(date, zone), day, inMonth, date };
  });
}

/** The day keys an entry covers: its start alone for a moment, every day it
 * spans otherwise (the end is exclusive, so a 10:00 end is not a day of its own
 * unless it falls after midnight). */
function coversDay(entry: CalendarEntry, key: string, zone: DisplayZone): boolean {
  // An all-day entry is a calendar date, so it is read in UTC whatever zone
  // the grid is in, or a reader west of Greenwich would see it a day early.
  if (entry.allDay) {
    return (
      key >= dayKey(entry.start, "UTC") &&
      key <= dayKey(new Date(entry.end.getTime() - 1), "UTC")
    );
  }
  const first = dayKey(entry.start, zone);
  if (isCalendarMoment(entry.start, entry.end)) return key === first;
  const last = dayKey(new Date(entry.end.getTime() - 1), zone);
  return key >= first && key <= last;
}

/**
 * The month as a grid. Its arrows are links to the neighbouring months' own
 * pages (`/calendar/2026/12`) rather than a state, so every month is an address
 * a reader can share and a crawler can follow; an arrow past the served range
 * is drawn disabled rather than linking to a 404.
 *
 * `month` is the month a page names. Without it (the calendar's own month
 * view) the grid shows the reader's current month, in their zone once hydrated.
 */
export function CalendarMonth({
  entries,
  now,
  region,
  month: fixed,
  recordedSince,
}: {
  entries: CalendarEntry[];
  now: Date;
  region: Region;
  month?: Month;
  recordedSince: Date | null;
}) {
  const { t } = useTranslation("components/calendar/month");
  const { locale } = useFormat();
  const zone = useDisplayZone();
  const current = monthOf(now, zone);
  const month = fixed ?? current;
  const days = useMemo(() => gridDays(month, zone), [month, zone]);
  const today = dayKey(now, zone);
  const previous = shiftCalendarMonth(month, -1);
  const next = shiftCalendarMonth(month, 1);
  const atEarliest = !isServedCalendarMonth(previous, now);

  const arrow = (target: Month, label: string, icon: ReactNode) =>
    isServedCalendarMonth(target, now) ? (
      <Button asChild size="icon" variant="ghost">
        <Link href={ROUTES.CALENDAR_MONTH(region, target)} aria-label={label} title={label}>
          {icon}
        </Link>
      </Button>
    ) : (
      <Button size="icon" variant="ghost" disabled aria-label={label}>
        {icon}
      </Button>
    );

  return (
    <Panel>
      <PanelHeader className="flex items-center justify-between gap-3">
        <PanelTitle className="capitalize">
          {fixed ? (
            formatMonth(zonedDate(month.year, month.month, 1, zone), zone, locale)
          ) : (
            <Link href={ROUTES.CALENDAR_MONTH(region, month)} className="hover:underline">
              {formatMonth(zonedDate(month.year, month.month, 1, zone), zone, locale)}
            </Link>
          )}
        </PanelTitle>
        <div className="flex items-center gap-1">
          {arrow(previous, t("previous"), <CaretLeftIcon className="size-4" />)}
          {compareCalendarMonths(month, current) !== 0 ? (
            <Button asChild size="sm" variant="ghost">
              <Link href={ROUTES.CALENDAR_MONTH(region, current)}>{t("today")}</Link>
            </Button>
          ) : null}
          {arrow(next, t("next"), <CaretRightIcon className="size-4" />)}
        </div>
      </PanelHeader>
      <PanelContent className="p-0">
        <div className="grid grid-cols-7 border-b border-fd-border text-center text-xs uppercase text-fd-muted-foreground">
          {days.slice(0, 7).map(({ key, date }) => (
            <div key={key} className="py-2">
              {formatWeekday(date, zone, locale)}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map(({ key, day, inMonth }) => {
            const onDay = entries.filter((entry) => coversDay(entry, key, zone));
            return (
              <div
                key={key}
                className={cn(
                  "min-h-24 border-b border-r border-fd-border p-1 [&:nth-child(7n)]:border-r-0",
                  !inMonth && "bg-fd-secondary/20 text-fd-muted-foreground",
                )}
              >
                <div
                  className={cn(
                    "mb-1 inline-flex size-6 items-center justify-center rounded-full text-xs",
                    key === today && "bg-brand font-semibold text-white",
                  )}
                >
                  {day}
                </div>
                <div className="flex flex-col gap-0.5">
                  {onDay.map((entry) => {
                    const title = calendarTitle(entry.titles, locale, entry.title);
                    const inner = (
                      <>
                        <span className={cn("size-1.5 shrink-0 rounded-full", entryAccent(entry.color))} />
                        <span className="truncate">{title}</span>
                      </>
                    );
                    const className =
                      "flex items-center gap-1 truncate rounded bg-fd-secondary/50 px-1 py-0.5 text-[0.6875rem] leading-tight";
                    return entry.link ? (
                      <a
                        key={entry.id}
                        href={entry.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={title}
                        className={cn(className, "hover:bg-fd-secondary")}
                      >
                        {inner}
                      </a>
                    ) : (
                      <span key={entry.id} title={title} className={className}>
                        {inner}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        {atEarliest && recordedSince ? (
          <p className="px-4 py-3 text-xs text-fd-muted-foreground">{t("recorded-since")}</p>
        ) : null}
      </PanelContent>
    </Panel>
  );
}
