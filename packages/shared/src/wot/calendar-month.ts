/**
 * The calendar's months, as pages of their own (`/calendar/2026/12`).
 *
 * A month is read in UTC throughout. The pages are prerendered, so the server
 * has no reader's timezone to draw them in, and the monthly articles date their
 * entries by the calendar day, which is a UTC date (see `coversDay` in the
 * month grid). The grid redraws itself in the reader's zone once hydrated; the
 * month a URL names does not move with it.
 */

import { CalendarKind, calendarKind, calendarTitle } from "./portal-calendar";

/** A calendar month, `month` counted from 1 like the URL writes it. */
export type CalendarMonth = { year: number; month: number };

/**
 * The first month a page is served for: March 2025, the first "WoT Monthly"
 * article carrying a calendar. Nothing earlier exists anywhere upstream (the
 * articles before it have no widget, and the home page calendar was only
 * captured from November 2026), so an earlier page could only ever be empty.
 */
export const CALENDAR_FIRST_MONTH: CalendarMonth = { year: 2025, month: 3 };

const monthIndex = ({ year, month }: CalendarMonth) => year * 12 + (month - 1);

const fromIndex = (index: number): CalendarMonth => ({
  year: Math.floor(index / 12),
  month: (((index % 12) + 12) % 12) + 1,
});

/** The month an instant falls in, in UTC. */
export const calendarMonthOf = (at: Date): CalendarMonth => ({
  year: at.getUTCFullYear(),
  month: at.getUTCMonth() + 1,
});

export const shiftCalendarMonth = (at: CalendarMonth, delta: number): CalendarMonth =>
  fromIndex(monthIndex(at) + delta);

export const compareCalendarMonths = (a: CalendarMonth, b: CalendarMonth): number =>
  monthIndex(a) - monthIndex(b);

/**
 * The last month a page is served for: the one after `now`, because the next
 * month's article is published before it starts and is captured as soon as it
 * is (`portal-monthly-cron` reads the previous, current and next month).
 */
export const lastCalendarMonth = (now: Date): CalendarMonth =>
  shiftCalendarMonth(calendarMonthOf(now), 1);

/** Whether a month has a page: from `CALENDAR_FIRST_MONTH` to the month after
 * `now`. Anything else is a 404, or every month anybody types becomes a live
 * URL held in the page cache. */
export const isServedCalendarMonth = (at: CalendarMonth, now: Date): boolean =>
  compareCalendarMonths(at, CALENDAR_FIRST_MONTH) >= 0 &&
  compareCalendarMonths(at, lastCalendarMonth(now)) <= 0;

/** Every month with a page, oldest first. What the sitemap lists. */
export function servedCalendarMonths(now: Date): CalendarMonth[] {
  const first = monthIndex(CALENDAR_FIRST_MONTH);
  const last = monthIndex(lastCalendarMonth(now));
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => fromIndex(first + i));
}

/** The month as a half-open UTC interval: its first instant, and the first
 * instant of the month after. */
export const calendarMonthBounds = (at: CalendarMonth): { start: Date; end: Date } => ({
  start: new Date(Date.UTC(at.year, at.month - 1, 1)),
  end: new Date(Date.UTC(at.year, at.month, 1)),
});

/**
 * Whether an entry belongs on a month's page: whether any of it falls inside
 * the month. An entry's end is exclusive (an all-day entry ends at midnight
 * after its last day), so one ending at the month's first instant is not in it.
 */
export function overlapsCalendarMonth(start: Date, end: Date, at: CalendarMonth): boolean {
  const bounds = calendarMonthBounds(at);
  return start < bounds.end && end > bounds.start;
}

/** The two path segments of a month's page, the month always on two digits:
 * `{ year: "2027", month: "01" }`. */
export const calendarMonthSegments = (at: CalendarMonth): { year: string; month: string } => ({
  year: String(at.year).padStart(4, "0"),
  month: String(at.month).padStart(2, "0"),
});

/**
 * A month's page segments, read back. `canonical` is false when the month is
 * a valid one written in a form other than its page's own (`/2027/1`), which
 * the page answers with a redirect rather than a second address for the same
 * month. Anything else (`2026/13`, `26/12`, `2026/dec`) is null.
 */
export function parseCalendarMonth(
  year: string,
  month: string,
): { month: CalendarMonth; canonical: boolean } | null {
  if (!/^\d{4}$/.test(year) || !/^\d{1,2}$/.test(month)) return null;
  const at = { year: Number(year), month: Number(month) };
  if (at.month < 1 || at.month > 12) return null;
  const segments = calendarMonthSegments(at);
  return { month: at, canonical: segments.year === year && segments.month === month };
}

/** The month as the API names it: `2026-12`. */
export const calendarMonthKey = (at: CalendarMonth): string => {
  const { year, month } = calendarMonthSegments(at);
  return `${year}-${month}`;
};

/** `calendarMonthKey`, read back. Strict: the API takes one spelling. */
export function parseCalendarMonthKey(key: string): CalendarMonth | null {
  const match = /^(\d{4})-(\d{2})$/.exec(key);
  if (!match) return null;
  const parsed = parseCalendarMonth(match[1], match[2]);
  return parsed?.canonical ? parsed.month : null;
}

/** What a month's page answers, decided from its two path segments. */
export enum CalendarMonthOutcome {
  /** No such month, or one outside the served range. */
  NotFound = "not-found",
  /** A served month written another way (`/2027/1`): sent to its page. */
  Redirect = "redirect",
  Page = "page",
}

export type CalendarMonthResolution =
  | { outcome: CalendarMonthOutcome.NotFound }
  | { outcome: CalendarMonthOutcome.Redirect | CalendarMonthOutcome.Page; month: CalendarMonth };

/**
 * The page's whole decision, out of the route so it can be tested: a month
 * outside the range is a 404 before its spelling is looked at, so a redirect
 * never lands on a page that does not exist.
 */
export function resolveCalendarMonthPage(
  year: string,
  month: string,
  now: Date,
): CalendarMonthResolution {
  const parsed = parseCalendarMonth(year, month);
  if (!parsed || !isServedCalendarMonth(parsed.month, now)) {
    return { outcome: CalendarMonthOutcome.NotFound };
  }
  return {
    outcome: parsed.canonical ? CalendarMonthOutcome.Page : CalendarMonthOutcome.Redirect,
    month: parsed.month,
  };
}

/**
 * The served months that hold at least one entry, oldest first: the ones worth
 * submitting to a search engine. A month holding none still has a page (the
 * chain of months stays unbroken) but says nothing, so it is kept out of the
 * index. Not August 2025, though its article answers 404: an entry spanning
 * months is repeated in each article it touches, so the neighbouring articles
 * fill it (four entries on Europe, measured 2027-01-02).
 */
export function calendarMonthsWithEntries(
  entries: readonly { start: Date; end: Date }[],
  now: Date,
): CalendarMonth[] {
  return servedCalendarMonths(now).filter((at) =>
    entries.some((entry) => overlapsCalendarMonth(entry.start, entry.end, at)),
  );
}

/** The kinds a month's description names first: what a reader plays or
 * watches, ahead of the sales, seasons and updates every month carries. */
const HIGHLIGHTED = new Set([CalendarKind.Event, CalendarKind.Competitive, CalendarKind.Livestream]);

/**
 * The titles a month's page names in its description, in the reader's
 * language: its events, tournaments and broadcasts first, then anything else,
 * each in the order it starts, each title once (an entry carried by both of
 * Wargaming's calendars, or repeated across two articles, is still one thing).
 */
export function calendarMonthHighlights(
  entries: readonly {
    title: string;
    titles: Record<string, string>;
    icon: string;
    start: Date;
  }[],
  locale: string,
  limit: number,
): string[] {
  const ordered = [...entries].sort((a, b) => {
    const rank = (icon: string) => (HIGHLIGHTED.has(calendarKind(icon)) ? 0 : 1);
    return rank(a.icon) - rank(b.icon) || a.start.getTime() - b.start.getTime();
  });
  const titles: string[] = [];
  for (const entry of ordered) {
    const title = calendarTitle(entry.titles, locale, entry.title).trim();
    if (title && !titles.includes(title)) titles.push(title);
    if (titles.length === limit) break;
  }
  return titles;
}
