import {
  portalEventsByRegion,
  portalMonthlyEventsByRegion,
  type PortalMonthlyEventRow,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { asc, getTableColumns, isNull, min, sql, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { db } from "@unicum.gg/core/db";
import { sameEntry } from "./article-slug";

export enum PortalCalendarSource {
  /** The home page widget, dated to the minute. */
  Widget = "widget",
  /** The "WoT Monthly" article, dated by the day. */
  Monthly = "monthly",
}

export type PortalCalendarEntry = {
  /** Stable across reads. */
  id: string;
  source: PortalCalendarSource;
  title: string;
  titles: Record<string, string>;
  /** The entry's text by portal language code, empty when it has none. */
  descriptions: Record<string, string>;
  category: string;
  color: string;
  icon: string;
  start: Date;
  /** Exclusive. An all-day entry ends at midnight UTC after its last day. */
  end: Date;
  /** Dated by the day (the monthly article), so drawn without a clock time. */
  allDay: boolean;
  link: string | null;
  banner: string | null;
  thumbnail: string | null;
  discordEventId: string | null;
};

export type PortalCalendar = {
  region: Region;
  /** The earliest date anything was recorded for: nothing before it can be
   * known, which the page says rather than showing an empty past. */
  recordedSince: Date | null;
  entries: PortalCalendarEntry[];
};

const DAY_MS = 86_400_000;

/** Rows captured before the parser made images absolute hold `//host/...`. */
const absoluteImage = (src: string | null): string | null =>
  !src ? null : src.startsWith("//") ? `https:${src}` : src;
const utcDay = (date: string) => new Date(`${date}T00:00:00Z`);

/**
 * An entry the editors dated so far before its own month that it can only be
 * a typo ("Random Events" in November 2025, dated 24 November 2022). Kept in
 * the table as published, left off the calendar.
 */
const MAX_DAYS_BEFORE_PERIOD = 180;

/**
 * One row per entry. An entry spanning several months (a Battle Pass season, a
 * token store, an Onslaught season) is listed again in every month's article,
 * so the same start and title arrive once per month, sometimes with the end
 * corrected in between; the latest article's copy is kept, being the one the
 * editors touched last.
 */
function distinctMonthly(rows: PortalMonthlyEventRow[]): PortalMonthlyEventRow[] {
  const byEntry = new Map<string, PortalMonthlyEventRow>();
  for (const row of rows) {
    const periodStart = utcDay(`${row.period}-01`).getTime();
    if (utcDay(row.endDate).getTime() < periodStart - MAX_DAYS_BEFORE_PERIOD * DAY_MS) continue;
    const key = `${row.startDate}|${row.title}`;
    const held = byEntry.get(key);
    if (!held || held.period < row.period) byEntry.set(key, row);
  }
  return [...byEntry.values()];
}

/**
 * Narrow a jsonb map of translations down to the codes a caller will read.
 *
 * In SQL rather than after the read, which is the whole point: an entry's text
 * in eleven languages is fetched, decoded and then thrown away one language
 * short of being rendered, and it is the bulk of the payload (844 KB over 199
 * entries on Europe, 82% of it `descriptions`). Postgres keeps the two or three
 * keys that will be read and nothing crosses the wire that nobody renders.
 *
 * `jsonb_each` rather than `jsonb_build_object` of each code, because the codes
 * are the caller's and a key the entry does not hold must be absent rather than
 * null: `calendarTitle` walks them in order and reads the first one present.
 */
function onlyLanguages(column: PgColumn, codes: string[]): SQL<Record<string, string>> {
  return sql<Record<string, string>>`(
    SELECT coalesce(jsonb_object_agg(t.key, t.value), '{}'::jsonb)
    FROM jsonb_each(${column}) AS t
    WHERE t.key = ANY(ARRAY[${sql.join(
      codes.map((code) => sql`${code}`),
      sql`, `,
    )}]::text[])
  )`;
}

/**
 * Every entry the region's calendar has held, both sources, oldest first.
 * Whole rather than windowed: both publish a handful of entries a week, and the
 * page draws a month grid over the whole record.
 *
 * An entry both sources carry (same article slug, overlapping dates) is drawn once:
 * the widget's, which knows the time of day, with the monthly article's text.
 *
 * `languages` narrows the titles and texts to the portal codes the caller will
 * read (`calendarLanguageCodes`); absent, every language the portal published is
 * returned, which is what a caller who named none asked for.
 */
export async function readPortalCalendar(
  region: Region,
  languages?: string[],
): Promise<PortalCalendar> {
  const widget = portalEventsByRegion[region];
  const monthly = portalMonthlyEventsByRegion[region];
  const widgetColumns = languages
    ? { ...getTableColumns(widget), titles: onlyLanguages(widget.titles, languages) }
    : getTableColumns(widget);
  const monthlyColumns = languages
    ? {
        ...getTableColumns(monthly),
        titles: onlyLanguages(monthly.titles, languages),
        descriptions: onlyLanguages(monthly.descriptions, languages),
      }
    : getTableColumns(monthly);
  const [rows, monthlyRows, [since]] = await Promise.all([
    db
      .select(widgetColumns)
      .from(widget)
      .where(isNull(widget.supersededAt))
      .orderBy(asc(widget.startAt)),
    db
      .select(monthlyColumns)
      .from(monthly)
      .where(isNull(monthly.removedAt))
      .orderBy(asc(monthly.startDate), asc(monthly.position)),
    db.select({ at: min(widget.firstSeenAt) }).from(widget),
  ]);

  const entries: PortalCalendarEntry[] = rows.map((row) => ({
    id: `${row.path}@${row.startAt.getTime()}`,
    source: PortalCalendarSource.Widget,
    title: row.title,
    titles: row.titles,
    descriptions: {},
    category: row.category,
    color: row.color,
    icon: row.icon,
    start: row.startAt,
    end: row.endAt,
    allDay: false,
    // The banner is read from the article and stays null until it answers:
    // the widget carries entries whose article is still a draft (a 404).
    link: row.banner === null ? null : row.link,
    // `''` records an article without one, which is no banner to a reader.
    banner: row.banner || null,
    thumbnail: row.thumbnail,
    discordEventId: row.discordEventId,
  }));

  for (const row of distinctMonthly(monthlyRows)) {
    const start = utcDay(row.startDate);
    const end = new Date(utcDay(row.endDate).getTime() + DAY_MS);
    const twin = entries.find(
      (e) =>
        e.source === PortalCalendarSource.Widget &&
        sameEntry(e, { link: row.link, title: row.title, start, end }),
    );
    if (twin) {
      twin.descriptions = { ...row.descriptions, ...twin.descriptions };
      twin.banner ??= absoluteImage(row.image);
      // The widget's article still a draft, the monthly one out: the latter.
      if (!twin.link && row.articleAnswers) twin.link = row.link;
      continue;
    }
    entries.push({
      id: `monthly:${row.period}:${row.startDate}:${row.title}`,
      source: PortalCalendarSource.Monthly,
      title: row.title,
      titles: row.titles,
      descriptions: row.descriptions,
      category: row.category,
      color: row.color,
      icon: row.icon,
      start,
      end,
      allDay: true,
      // Only once the article answers (`checkMonthlyArticles`): the editors
      // link articles still in draft.
      link: row.articleAnswers ? row.link : null,
      banner: absoluteImage(row.image),
      thumbnail: null,
      discordEventId: null,
    });
  }
  entries.sort((a, b) => a.start.getTime() - b.start.getTime());

  const firstMonthlyRow = monthlyRows.length
    ? monthlyRows.reduce((a, b) => (a.period < b.period ? a : b))
    : null;
  // The first article's month, not its earliest date: entries carried over
  // from before reach back further than anything that was published then.
  const firstMonthly = firstMonthlyRow ? utcDay(`${firstMonthlyRow.period}-01`) : null;
  const firstWidget = since?.at ?? null;
  const recordedSince =
    firstMonthly && firstWidget
      ? firstMonthly < firstWidget
        ? firstMonthly
        : firstWidget
      : (firstMonthly ?? firstWidget);
  return { region, recordedSince, entries };
}
