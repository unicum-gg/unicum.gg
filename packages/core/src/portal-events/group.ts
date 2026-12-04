import { portalEventsByRegion, type PortalEventRow } from "@unicum.gg/shared";
import { Region } from "@unicum.gg/wargaming";
import { and, gt, isNull } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";

/**
 * One calendar entry as the community sees it: the same entry on several
 * regions is one entry, since the three portals usually publish an event with
 * the same article, title and dates (Black Friday 2026 was identical on all
 * three), and three copies of it differing by a prefix are noise.
 *
 * Regions whose dates differ are still one entry when the dates overlap: Holiday
 * Ops 2027 began at 06:00 UTC on EU and 10:00 on NA, and went out as two cards
 * pinging the role twice. The lead then carries the earliest start and the
 * latest end, and `regionSpans` each region's own. An update stays apart, since
 * it is a moment rather than a span: 2.4.2 reached NA on the 24th and EU on the
 * 25th, and one event would be at the wrong time for one of them.
 */
export type PortalEventGroup = {
  key: string;
  /** In `DISCORD_REGIONS` order, so EU leads when it is there. */
  regions: Region[];
  /** The leading region's row, which the title, link and banner are read from. */
  lead: PortalEventRow;
  rows: { region: Region; row: PortalEventRow }[];
  /** The article of the monthly entry that is this one, when it answers and
   * the widget's does not yet (`attachMonthlyLinks`). */
  monthlyLink?: string | null;
};

/**
 * The regions whose calendar goes to the community server, in the order an
 * entry names them. Wargaming's three portals, not every region we serve:
 * China's calendar is published by its own operator, in Chinese only, under
 * articles of its own, so none of its entries is ever the one the others
 * carry, and its titles would reach an English-speaking server untranslated.
 * It stays captured and on `/cn/calendar`. Judging "on every region" against
 * `REGIONS` instead put `[EU · NA · ASIA]` in front of every event the day
 * China was served.
 */
export const DISCORD_REGIONS: readonly Region[] = [Region.EU, Region.NA, Region.ASIA];

const groupKey = (row: PortalEventRow) =>
  `${row.path}|${row.startAt.getTime()}|${row.endAt.getTime()}|${row.title}`;

/** An entry shorter than this is a moment (an update going live), not a span. */
export const POINT_ENTRY_MS = 10 * 60 * 1000;
const isPoint = (row: PortalEventRow) =>
  row.endAt.getTime() - row.startAt.getTime() < POINT_ENTRY_MS;

/** Every entry that has not ended yet, grouped across the regions. */
export async function readOpenPortalEventGroups(
  now = new Date(),
): Promise<PortalEventGroup[]> {
  const groups = new Map<string, PortalEventGroup>();
  for (const region of DISCORD_REGIONS) {
    const table = portalEventsByRegion[region];
    const rows = await db
      .select()
      .from(table)
      .where(and(isNull(table.supersededAt), gt(table.endAt, now)));
    for (const row of rows) {
      const key = groupKey(row);
      const group = groups.get(key);
      if (group) {
        group.regions.push(region);
        group.rows.push({ region, row });
      } else {
        groups.set(key, { key, regions: [region], lead: row, rows: [{ region, row }] });
      }
    }
  }
  return mergeRelinked(mergeOverlapping([...groups.values()]))
    .map(settle)
    .sort((a, b) => a.lead.startAt.getTime() - b.lead.startAt.getTime());
}

/** One article, one title, overlapping dates: one entry whatever the hours. */
function mergeOverlapping(groups: PortalEventGroup[]): PortalEventGroup[] {
  const merged: PortalEventGroup[] = [];
  for (const group of groups) {
    const { row } = group.rows[0];
    const into = isPoint(row)
      ? undefined
      : merged.find(({ rows: [{ row: other }] }) =>
          !isPoint(other) &&
          other.path === row.path &&
          other.title === row.title &&
          row.startAt < other.endAt &&
          row.endAt > other.startAt,
        );
    if (into) into.rows.push(...group.rows);
    else merged.push(group);
  }
  return merged;
}

/**
 * Order the rows by region, and pick the lead: the first region's row, unless
 * its article does not answer and another's does, dated from the earliest start
 * to the latest end of them all.
 */
function settle(group: PortalEventGroup): PortalEventGroup {
  const rows = [...group.rows].sort(
    (a, b) => DISCORD_REGIONS.indexOf(a.region) - DISCORD_REGIONS.indexOf(b.region),
  );
  const lead = (rows.find(({ row }) => row.banner !== null) ?? rows[0]).row;
  const start = Math.min(...rows.map(({ row }) => row.startAt.getTime()));
  const end = Math.max(...rows.map(({ row }) => row.endAt.getTime()));
  return {
    ...group,
    rows,
    regions: rows.map(({ region }) => region),
    lead: { ...lead, startAt: new Date(start), endAt: new Date(end) },
  };
}

/** Each region's dates, when they are not all the same; null when they are. */
export function regionSpans(
  group: PortalEventGroup,
): { region: Region; start: Date; end: Date }[] | null {
  const spans = group.rows.map(({ region, row }) => ({
    region,
    start: row.startAt,
    end: row.endAt,
  }));
  const same = spans.every(
    (span) =>
      span.start.getTime() === spans[0].start.getTime() &&
      span.end.getTime() === spans[0].end.getTime(),
  );
  return same ? null : spans;
}

/**
 * Join the groups that hold one Discord event. Only `supersedeRelinked` puts
 * one event on two articles: a region whose link Wargaming corrected before the
 * others' carries the event over to its new article, and left as two groups the
 * event would be rewritten for each in turn every hour. `settle` leads it with
 * a row whose article answers, which is the corrected one.
 */
function mergeRelinked(groups: PortalEventGroup[]): PortalEventGroup[] {
  const byEvent = new Map<string, PortalEventGroup>();
  const merged: PortalEventGroup[] = [];
  for (const group of groups) {
    const eventId = group.rows.find(({ row }) => row.discordEventId)?.row.discordEventId;
    const into = eventId ? byEvent.get(eventId) : undefined;
    if (!into) {
      if (eventId) byEvent.set(eventId, group);
      merged.push(group);
      continue;
    }
    into.rows.push(...group.rows);
  }
  return merged;
}

/** "EU · NA · ASIA", the regions an entry runs on. */
export const regionsLabel = (regions: Region[]) =>
  regions.map((region) => region.toUpperCase()).join(" · ");

/** Whether an entry is on every region, so its name needs no prefix. */
export const isEverywhere = (regions: Region[]) =>
  DISCORD_REGIONS.every((region) => regions.includes(region));
