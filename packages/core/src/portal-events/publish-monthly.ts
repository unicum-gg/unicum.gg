import { createHash } from "node:crypto";
import {
  CalendarKind,
  calendarKind,
  env,
  portalEventsByRegion,
  portalMonthlyEventsByRegion,
  type PortalMonthlyEventRow,
} from "@unicum.gg/shared";
import { REGIONS, WargamingHttpError, type Region } from "@unicum.gg/wargaming";
import { and, eq, gte, isNull } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { botFetch } from "@unicum.gg/core/discord";
import { wg } from "@unicum.gg/core/wargaming/client";
import { clamp } from "@unicum.gg/core/discord/announce";
import {
  calendarUrlForRegions,
  emoji,
  EVENT_LIMITS,
  LATE_START_MS,
} from "./discord";
import { bannerImage, EVENT_ACTIVE } from "./publish";
import { sameEntry, titleKey } from "./article-slug";
import { paced, readPastChallenge } from "./paced";

/**
 * The monthly articles' entries as Discord scheduled events, all-day.
 *
 * Only the kinds a reader plays or watches: an event, a tournament, a
 * broadcast, an update. Not the Specials, which are sales and partner offers
 * (a month of Boosteroid rewards is not something to be reminded of on the
 * day), nor the Battle Pass, which the home widget already carries with its
 * times. No card either: an article lands about ten entries at once on the
 * first of the month, and ten pings in a row would teach the role to mute
 * itself. The scheduled event pings nobody, and reminds whoever asked to be.
 */
const PUBLISHED = new Set([
  CalendarKind.Event,
  CalendarKind.Competitive,
  CalendarKind.Livestream,
  CalendarKind.Update,
]);

const DAY_MS = 86_400_000;
const utcDay = (date: string) => new Date(`${date}T00:00:00Z`);

/** A monthly entry the widget turned out to carry too, whose event was made
 * before the widget's copy appeared: removed, the widget's event stays. */
type Twin = { region: Region; row: PortalMonthlyEventRow };

type MonthlyGroup = {
  key: string;
  regions: Region[];
  /** The latest article's row: the editors touched it last. */
  lead: PortalMonthlyEventRow;
  /** Every row of the entry, repeats in later months included. */
  rows: { region: Region; row: PortalMonthlyEventRow }[];
  /** Each region's dates, from its latest article. */
  spans: Map<Region, PortalMonthlyEventRow>;
  /** The lead's article when it answers, null while it is a draft (or has none). */
  article: string | null;
};

/** The entries to publish: open, of a published kind, not already a widget
 * entry, one per entry across regions and months. */
async function readMonthlyGroups(now: Date): Promise<{ groups: MonthlyGroup[]; twins: Twin[] }> {
  const today = now.toISOString().slice(0, 10);
  const candidates: { region: Region; row: PortalMonthlyEventRow }[] = [];
  const twins: Twin[] = [];
  for (const region of REGIONS) {
    const table = portalMonthlyEventsByRegion[region];
    const widget = portalEventsByRegion[region];
    const [rows, widgetRows] = await Promise.all([
      db.select().from(table).where(and(isNull(table.removedAt), gte(table.endDate, today))),
      db
        .select({ link: widget.link, title: widget.title, start: widget.startAt, end: widget.endAt })
        .from(widget)
        .where(isNull(widget.supersededAt)),
    ]);
    for (const row of rows) {
      if (!PUBLISHED.has(calendarKind(row.icon))) continue;
      const start = utcDay(row.startDate);
      const end = new Date(utcDay(row.endDate).getTime() + DAY_MS);
      // The widget publishes this one already, with its times.
      if (widgetRows.some((w) => sameEntry(w, { link: row.link, title: row.title, start, end }))) {
        if (row.discordEventId) twins.push({ region, row });
        continue;
      }
      candidates.push({ region, row });
    }
  }
  // One entry is one title over overlapping days, whatever day each region
  // starts it on: the December 2026 articles started Winter Raid on the 10th
  // on EU and the 11th on NA, and keyed on the start it went out twice. The
  // dates are days, so the event spans both and its description says which is
  // whose. The widget's entries stay apart, since they carry real times.
  candidates.sort((a, b) => a.row.startDate.localeCompare(b.row.startDate));
  const groups: (MonthlyGroup & { from: string; to: string })[] = [];
  for (const { region, row } of candidates) {
    const key = titleKey(row.title);
    let group = groups.find(
      (g) => g.key === key && row.startDate <= g.to && row.endDate >= g.from,
    );
    if (!group) {
      group = {
        key,
        regions: [],
        lead: row,
        rows: [],
        spans: new Map(),
        article: null,
        from: row.startDate,
        to: row.endDate,
      };
      groups.push(group);
    }
    if (row.endDate > group.to) group.to = row.endDate;
    if (!group.regions.includes(region)) group.regions.push(region);
    group.rows.push({ region, row });
    const span = group.spans.get(region);
    if (!span || row.period > span.period) group.spans.set(region, row);
    if (row.period > group.lead.period) group.lead = row;
  }
  for (const group of groups) {
    group.regions.sort((a, b) => REGIONS.indexOf(a) - REGIONS.indexOf(b));
  }
  return { groups, twins };
}

const regionsLabel = (regions: Region[]) => regions.map((r) => r.toUpperCase()).join(" · ");

/** First and last day across the regions, each read from its latest article. */
function days(group: MonthlyGroup): { first: string; last: string } {
  const spans = [...group.spans.values()];
  return {
    first: spans.reduce((a, b) => (b.startDate < a ? b.startDate : a), spans[0].startDate),
    last: spans.reduce((a, b) => (b.endDate > a ? b.endDate : a), spans[0].endDate),
  };
}

function window(group: MonthlyGroup, now: Date): { start: Date; end: Date } {
  const { first, last } = days(group);
  const start = utcDay(first);
  // The last day ends a minute before midnight UTC, so the event reads as the
  // whole day rather than spilling into the next.
  const end = new Date(utcDay(last).getTime() + DAY_MS - 60_000);
  const earliest = new Date(now.getTime() + LATE_START_MS);
  return { start: start < earliest ? earliest : start, end };
}

function eventName(group: MonthlyGroup): string {
  const prefix = group.regions.length === REGIONS.length ? "" : `[${regionsLabel(group.regions)}] `;
  return clamp(`${prefix}${group.lead.title}`, EVENT_LIMITS.name);
}

function eventDescription(group: MonthlyGroup): string {
  const { lead } = group;
  const day = (date: string) =>
    utcDay(date).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
  const range = (first: string, last: string) =>
    first === last ? day(first) : `${day(first)} to ${day(last)}`;
  const spans = [...group.spans.entries()];
  const same = spans.every(
    ([, row]) => row.startDate === spans[0][1].startDate && row.endDate === spans[0][1].endDate,
  );
  const dates = same
    ? range(spans[0][1].startDate, spans[0][1].endDate)
    : group.regions
        .map((region) => {
          const row = group.spans.get(region)!;
          return `${region.toUpperCase()}: ${range(row.startDate, row.endDate)}`;
        })
        .join(" · ");
  const text = lead.descriptions.en?.split("\n\n")[0] ?? "";
  const lines = [
    `${emoji(lead.icon)} ${lead.category} · ${regionsLabel(group.regions)}`,
    `${dates} (all day: Wargaming dates it by the day)`,
  ];
  if (text) lines.push("", text);
  lines.push("", "Source: WoT Monthly");
  if (group.article) lines.push(group.article);
  lines.push("", `Every event, day by day: ${calendarUrlForRegions(group.regions)}`);
  return clamp(lines.join("\n"), EVENT_LIMITS.description);
}

function eventHash(group: MonthlyGroup, now: Date): string {
  const { end } = window(group, now);
  return createHash("sha1")
    .update([eventName(group), eventDescription(group), days(group).first, end.toISOString(), group.article ?? "", group.regions.join()].join("|"))
    .digest("hex");
}

function eventBody(group: MonthlyGroup, now: Date, opts: { image?: string | null; started?: boolean } = {}) {
  const { start, end } = window(group, now);
  // An entry with no page to send to is located at our calendar, which has it.
  const location = group.article ?? calendarUrlForRegions(group.regions);
  return {
    name: eventName(group),
    description: eventDescription(group),
    privacy_level: 2,
    entity_type: 3,
    entity_metadata: { location: clamp(location, EVENT_LIMITS.location) },
    ...(opts.started ? {} : { scheduled_start_time: start.toISOString() }),
    scheduled_end_time: end.toISOString(),
    ...(opts.image ? { image: opts.image } : {}),
  };
}

/**
 * Whether an article answers: true, false on a 404, null when the portal could
 * not tell (the shield, a timeout). The December 2026 articles linked Winter
 * Raid, the Tankmas stream and the AMD Winter Invitational to pages still in
 * draft, and the events sent readers to a 404.
 */
async function articleAnswers(region: Region, link: string): Promise<boolean | null> {
  try {
    await paced();
    await readPastChallenge(() => wg.region(region).portal.events.articleImage({ link }));
    return true;
  } catch (err) {
    if (err instanceof WargamingHttpError && err.status === 404) return false;
    console.warn(`[portal-monthly] ${region} article ${link}:`, err);
    return null;
  }
}

async function updateRows(
  group: MonthlyGroup,
  set: Partial<{ discordEventId: string; discordSyncedHash: string }>,
): Promise<void> {
  for (const { region, row } of group.rows) {
    const table = portalMonthlyEventsByRegion[region];
    await db
      .update(table)
      .set(set)
      .where(
        and(eq(table.period, row.period), eq(table.startDate, row.startDate), eq(table.title, row.title)),
      );
  }
}

/** Publish the open monthly entries as scheduled events. `dry` writes nothing. */
export async function publishMonthlyEvents({ dry = false }: { dry?: boolean } = {}): Promise<string[]> {
  const log: string[] = [];
  const guild = env.DISCORD_GUILD_ID;
  const now = new Date();
  const { groups, twins } = await readMonthlyGroups(now);
  for (const id of new Set(twins.map((t) => t.row.discordEventId!))) {
    if (dry) {
      log.push(`delete monthly event ${id}: the widget carries it`);
      continue;
    }
    // A 404 means it is already gone, which is the same outcome.
    await botFetch(`/guilds/${guild}/scheduled-events/${id}`, { method: "DELETE" });
    // Every row that pointed at it lets go, the twins' and those of regions
    // whose widget does not carry the entry (they get an event of their own).
    for (const region of REGIONS) {
      const table = portalMonthlyEventsByRegion[region];
      await db
        .update(table)
        .set({ discordEventId: null, discordSyncedHash: null })
        .where(eq(table.discordEventId, id));
    }
    log.push(`deleted monthly event ${id}: the widget carries it`);
  }
  const deleted = new Set(twins.map((t) => t.row.discordEventId!));
  for (const group of groups) {
    for (const { row } of group.rows) {
      if (row.discordEventId && deleted.has(row.discordEventId)) {
        row.discordEventId = null;
        row.discordSyncedHash = null;
      }
    }
    try {
      const existing = group.rows.find(({ row }) => row.discordEventId)?.row.discordEventId ?? null;
      // Regions published apart before they were one entry: their other
      // events are our own duplicates, not a moderator's deletion to respect.
      const extras = [
        ...new Set(group.rows.map(({ row }) => row.discordEventId).filter((id) => id && id !== existing)),
      ] as string[];
      const synced = (hash: string) =>
        existing && !extras.length && group.rows.every(({ row }) => row.discordSyncedHash === hash);
      // Written with the article first: an event already synced that way is
      // left alone without asking the portal anything.
      group.article = group.lead.link;
      if (synced(eventHash(group, now))) continue;
      if (group.lead.link) {
        const region = group.rows.find(({ row }) => row === group.lead)!.region;
        const answers = await articleAnswers(region, group.lead.link);
        // Unknown is not "missing": asked again next run rather than flipping
        // the event to the calendar and back.
        if (answers === null) continue;
        if (!answers) group.article = null;
      }
      const hash = eventHash(group, now);
      if (synced(hash)) continue;
      if (dry) for (const id of extras) log.push(`delete monthly event ${id}: merged into ${existing}`);
      const body = eventBody(group, now);
      if (dry) {
        log.push(
          `${existing ? `update event ${existing}` : "create event"}: ${body.name}\n  ${body.scheduled_start_time} → ${body.scheduled_end_time}\n  ${body.description.replaceAll("\n", "\n  ")}`,
        );
        continue;
      }
      if (!existing) {
        const created = await botFetch<{ id: string }>(`/guilds/${guild}/scheduled-events`, {
          method: "POST",
          body: JSON.stringify(eventBody(group, now, { image: await bannerImage(group.lead.image) })),
        });
        if (!created?.id) {
          log.push(`monthly event not created: ${body.name}`);
          continue;
        }
        await updateRows(group, { discordEventId: created.id, discordSyncedHash: hash });
        log.push(`created monthly event ${created.id}: ${body.name}`);
        continue;
      }
      const current = await botFetch<{ status: number }>(`/guilds/${guild}/scheduled-events/${existing}`);
      // Deleted by a moderator, or Discord did not answer: left alone, since
      // recreating it would undo a deliberate removal.
      if (!current) continue;
      const updated = await botFetch(`/guilds/${guild}/scheduled-events/${existing}`, {
        method: "PATCH",
        body: JSON.stringify(eventBody(group, now, { started: current.status === EVENT_ACTIVE })),
      });
      if (updated) {
        // Only once the kept event is known to stand, so a merge never leaves
        // the entry with none.
        for (const id of extras) {
          await botFetch(`/guilds/${guild}/scheduled-events/${id}`, { method: "DELETE" });
          log.push(`deleted monthly event ${id}: merged into ${existing}`);
        }
        await updateRows(group, { discordEventId: existing, discordSyncedHash: hash });
        log.push(`updated monthly event ${existing}`);
      }
    } catch (err) {
      log.push(`failed: ${group.lead.title} (${String(err)})`);
    }
  }
  return log;
}
