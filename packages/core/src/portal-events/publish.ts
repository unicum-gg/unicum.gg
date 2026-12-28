import { env, portalEventsByRegion, portalMonthlyEventsByRegion } from "@unicum.gg/shared";
import { and, eq, gte, isNull } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { botCall, botFetch, discordBotEnabled } from "@unicum.gg/core/discord";
import {
  describeAnnouncement,
  editAnnouncement,
  postAnnouncement,
} from "@unicum.gg/core/discord/announce";
import { sameEntry } from "./article-slug";
import {
  articlePublished,
  eventAnnouncement,
  eventBody,
  eventDue,
  eventHash,
} from "./discord";
import { DISCORD_REGIONS, readOpenPortalEventGroups, type PortalEventGroup } from "./group";
import { findUnrecordedCard, findUnrecordedEvent, firstSeen } from "./orphans";

/** Discord's scheduled event status for one already running. */
export const EVENT_ACTIVE = 2;

/**
 * A card for an entry that began longer ago than this is not posted: that is
 * the first run after a deploy, or an outage, and pinging a role about an event
 * a week into its run tells nobody anything. The event itself is still created.
 */
const CARD_MAX_LATE_MS = 24 * 60 * 60 * 1000;

/** `discord_message_id` of an entry deliberately never announced. */
const NOT_ANNOUNCED = "";

/**
 * The card pings a role, so it waits for daytime in the community's timezone,
 * the window the other announcers keep. The scheduled event pings nobody and is
 * created whenever the entry is read.
 */
function announcingHours(now: Date): boolean {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(now),
  );
  return hour >= 9 && hour <= 22;
}

export function portalEventsPublishingEnabled(): boolean {
  return discordBotEnabled() && Boolean(env.DISCORD_GUILD_ID);
}

const eventUrl = (eventId: string) =>
  `https://discord.com/events/${env.DISCORD_GUILD_ID}/${eventId}`;

async function updateRows(
  group: PortalEventGroup,
  set: Partial<{
    discordEventId: string;
    discordSyncedHash: string;
    discordMessageId: string;
  }>,
): Promise<void> {
  for (const { region, row } of group.rows) {
    const table = portalEventsByRegion[region];
    await db
      .update(table)
      .set(set)
      .where(and(eq(table.path, row.path), eq(table.startAt, row.startAt)));
  }
}

/** The banner as a data URI, which is the only way Discord takes an event cover. */
export async function bannerImage(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "image/jpeg";
    const bytes = Buffer.from(await res.arrayBuffer());
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

type EventSync = {
  eventId: string | null;
  /** The existing event was rewritten: the entry changed since it was made. */
  rewritten: boolean;
};

/** Create the entry's scheduled event, or rewrite it when the entry changed. */
async function syncEvent(
  group: PortalEventGroup,
  now: Date,
  dry: boolean,
  log: string[],
): Promise<EventSync> {
  const guild = env.DISCORD_GUILD_ID;
  const existing = group.rows.find(({ row }) => row.discordEventId)?.row.discordEventId ?? null;
  const unchanged = { eventId: existing, rewritten: false };
  if (!eventDue(group, now)) return unchanged;
  const hash = eventHash(group);
  const synced = group.rows.every(({ row }) => row.discordSyncedHash === hash);
  if (existing && synced) return unchanged;

  if (!existing) {
    const body = eventBody(group, now);
    if (dry) {
      log.push(`create event: ${body.name}\n  ${body.scheduled_start_time} → ${body.scheduled_end_time}\n  ${body.description.replaceAll("\n", "\n  ")}`);
      return unchanged;
    }
    // Made by a tick stopped before it could record it: taken over, and
    // rewritten on the next tick since its hash is not stored.
    const orphan = await findUnrecordedEvent(guild!, body.name, firstSeen(group.rows));
    if (orphan) {
      await updateRows(group, { discordEventId: orphan });
      log.push(`took over unrecorded event ${orphan}: ${body.name}`);
      return { eventId: orphan, rewritten: false };
    }
    const created = await botFetch<{ id: string }>(`/guilds/${guild}/scheduled-events`, {
      method: "POST",
      body: JSON.stringify(eventBody(group, now, { image: await bannerImage(group.lead.banner) })),
    });
    if (!created?.id) {
      log.push(`event not created: ${body.name}`);
      return unchanged;
    }
    await updateRows(group, { discordEventId: created.id, discordSyncedHash: hash });
    log.push(`created event ${created.id}: ${body.name}`);
    return { eventId: created.id, rewritten: false };
  }

  if (dry) {
    log.push(`update event ${existing}: ${eventBody(group, now).name}`);
    return unchanged;
  }
  const { status, data: current } = await botCall<{ status: number }>(
    `/guilds/${guild}/scheduled-events/${existing}`,
  );
  if (status === 404) {
    // Deleted by a moderator. Recreating it would undo a deliberate removal,
    // so the entry is left as it is.
    log.push(`event ${existing} deleted on Discord, left alone`);
    return unchanged;
  }
  if (!current) {
    // Any other failure is Discord not answering now: the hash stays as it
    // was, so the next tick tries again.
    log.push(`event ${existing} not read (${status ?? "no answer"}), retried next tick`);
    return unchanged;
  }
  const updated = await botFetch(`/guilds/${guild}/scheduled-events/${existing}`, {
    method: "PATCH",
    body: JSON.stringify(
      eventBody(group, now, {
        started: current.status === EVENT_ACTIVE,
        // An event made before its article answered has no cover yet.
        image: await bannerImage(group.lead.banner),
      }),
    ),
  });
  if (!updated) return unchanged;
  await updateRows(group, { discordSyncedHash: hash });
  log.push(`updated event ${existing}`);
  return { eventId: existing, rewritten: true };
}

/**
 * Post the entry's card, once, and rewrite it whenever the event was: a region
 * read later than the others changes the regions the card names (Advent
 * Calendar 2026 went out as NA alone at 14:12, while the EU capture was held
 * by the portal's shield until 18:12).
 */
async function syncCard(
  group: PortalEventGroup,
  { eventId, rewritten }: EventSync,
  now: Date,
  dry: boolean,
  log: string[],
): Promise<void> {
  const channel = env.DISCORD_EVENTS_CHANNEL_ID;
  if (!channel) return;
  const posted = group.rows.find(({ row }) => row.discordMessageId)?.row.discordMessageId;
  if (posted) {
    if (!rewritten || dry) return;
    const card = eventAnnouncement(group, {
      pingRoleId: env.DISCORD_EVENTS_ROLE_ID ?? null,
      eventUrl: eventId ? eventUrl(eventId) : null,
    });
    if (await editAnnouncement(channel, posted, card)) {
      // A region read after the card carries no message id of its own yet.
      await updateRows(group, { discordMessageId: posted });
      log.push(`edited card ${posted}: ${group.lead.title}`);
    }
    return;
  }
  if (group.rows.some(({ row }) => row.discordMessageId !== null)) return;
  if (now.getTime() - group.lead.startAt.getTime() > CARD_MAX_LATE_MS) {
    if (!dry) await updateRows(group, { discordMessageId: NOT_ANNOUNCED });
    log.push(`not announced (began too long ago): ${group.lead.title}`);
    return;
  }
  if (!dry && !announcingHours(now)) return;
  const card = eventAnnouncement(group, {
    pingRoleId: env.DISCORD_EVENTS_ROLE_ID ?? null,
    eventUrl: eventId ? eventUrl(eventId) : null,
  });
  if (dry) {
    log.push(describeAnnouncement(card));
    return;
  }
  // Posted by a tick stopped before it could record it: taken over and
  // brought up to date rather than posted a second time.
  const orphan = await findUnrecordedCard(channel, card.embeds[0].title ?? "", firstSeen(group.rows));
  if (orphan) {
    await updateRows(group, { discordMessageId: orphan });
    await editAnnouncement(channel, orphan, card);
    log.push(`took over unrecorded card ${orphan}: ${group.lead.title}`);
    return;
  }
  const messageId = await postAnnouncement(channel, card);
  if (messageId) {
    await updateRows(group, { discordMessageId: messageId });
    log.push(`announced ${messageId}: ${group.lead.title}`);
  }
}

const DAY_MS = 86_400_000;

/**
 * Give each entry whose article does not answer yet the monthly article's
 * link, when the monthly calendar carries the same entry and its article does
 * answer (`sameEntry`, as the calendar page pairs them).
 */
async function attachMonthlyLinks(groups: PortalEventGroup[], now: Date): Promise<void> {
  const waiting = groups.filter((group) => !articlePublished(group));
  if (!waiting.length) return;
  const today = now.toISOString().slice(0, 10);
  for (const region of DISCORD_REGIONS) {
    const table = portalMonthlyEventsByRegion[region];
    const monthly = await db
      .select({ link: table.link, title: table.title, startDate: table.startDate, endDate: table.endDate })
      .from(table)
      .where(and(eq(table.articleAnswers, true), isNull(table.removedAt), gte(table.endDate, today)));
    for (const group of waiting) {
      if (group.monthlyLink) continue;
      const row = group.rows.find((r) => r.region === region)?.row;
      if (!row) continue;
      const twin = monthly.find((m) =>
        sameEntry(
          { link: row.link, title: row.title, start: row.startAt, end: row.endAt },
          {
            link: m.link,
            title: m.title,
            start: new Date(`${m.startDate}T00:00:00Z`),
            end: new Date(new Date(`${m.endDate}T00:00:00Z`).getTime() + DAY_MS),
          },
        ),
      );
      if (twin?.link) group.monthlyLink = twin.link;
    }
  }
}

/**
 * Publish every open calendar entry to the community server: a scheduled event
 * per entry, and a card in the events channel the first time it is seen.
 * `dry` writes nothing and returns what would be done.
 */
export async function publishPortalEvents({
  dry = false,
}: { dry?: boolean } = {}): Promise<string[]> {
  const log: string[] = [];
  const now = new Date();
  const groups = await readOpenPortalEventGroups(now);
  await attachMonthlyLinks(groups, now);
  for (const group of groups) {
    try {
      const event = await syncEvent(group, now, dry, log);
      await syncCard(group, event, now, dry, log);
    } catch (err) {
      log.push(`failed: ${group.lead.title} (${String(err)})`);
    }
  }
  return log;
}
