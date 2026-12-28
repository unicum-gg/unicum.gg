import { portalEventsByRegion, portalMonthlyEventsByRegion } from "@unicum.gg/shared";
import { isNotNull } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { botFetch } from "@unicum.gg/core/discord";
import { DISCORD_REGIONS } from "./group";

/**
 * A card or an event we made and never recorded, found again before making a
 * second one.
 *
 * Posting and recording are two steps, and the worker is redeployed by every
 * push to main, translation commits included: on 2026-12-28 a deployment
 * finished at 09:12:45, the old container posted the Week 5 sale's card at
 * 09:12:41 and was stopped before writing its id, and the next tick posted the
 * card again. So before creating either, the publisher asks Discord for one
 * that already says the same thing: made by a bot, under the same title, since
 * the entry was first seen, and referenced by no row of ours (a row's own card
 * or event is never an orphan, which is what keeps two entries sharing a title,
 * or a widget entry and its monthly twin, from adopting each other's).
 */

/**
 * When Discord made the object with this id (a snowflake).
 *
 * `BigInt(...)` rather than the `22n` literal form: core targets ES2022, where
 * that literal is fine, but `apps/web` targets ES2017 and type-checks core under
 * its own tsconfig, so the literals made `npx tsc --noEmit` fail for the whole
 * web app. The build never minded, which is why it went unnoticed; a red
 * validation command is worse than it sounds, since it leaves no way to tell a
 * real regression from the noise.
 */
const DISCORD_EPOCH_MS = BigInt(1420070400000);
const SNOWFLAKE_TIMESTAMP_SHIFT = BigInt(22);
const madeAt = (id: string) =>
  Number((BigInt(id) >> SNOWFLAKE_TIMESTAMP_SHIFT) + DISCORD_EPOCH_MS);

/** Every Discord id a calendar row already holds, across both sources. */
async function recordedIds(): Promise<Set<string>> {
  const ids = new Set<string>();
  for (const region of DISCORD_REGIONS) {
    const widget = portalEventsByRegion[region];
    const monthly = portalMonthlyEventsByRegion[region];
    const [cards, events, monthlyEvents] = await Promise.all([
      db.select({ id: widget.discordMessageId }).from(widget).where(isNotNull(widget.discordMessageId)),
      db.select({ id: widget.discordEventId }).from(widget).where(isNotNull(widget.discordEventId)),
      db.select({ id: monthly.discordEventId }).from(monthly).where(isNotNull(monthly.discordEventId)),
    ]);
    for (const { id } of [...cards, ...events, ...monthlyEvents]) if (id) ids.add(id);
  }
  return ids;
}

type Message = { id: string; author?: { bot?: boolean }; embeds?: { title?: string }[] };

/** Our card for this title posted since `since` and recorded nowhere, if any. */
export async function findUnrecordedCard(
  channel: string,
  title: string,
  since: Date,
): Promise<string | null> {
  const messages = await botFetch<Message[]>(`/channels/${channel}/messages?limit=50`);
  if (!messages?.length) return null;
  const recorded = await recordedIds();
  const found = messages.find(
    (message) =>
      message.author?.bot &&
      message.embeds?.[0]?.title === title &&
      madeAt(message.id) >= since.getTime() &&
      !recorded.has(message.id),
  );
  return found?.id ?? null;
}

type ScheduledEvent = { id: string; name: string; creator?: { bot?: boolean } };

/** A region prefix the event name may carry (`[NA] `), which a region read
 * after the event was made takes away. */
const withoutPrefix = (name: string) => name.replace(/^\[[^\]]*\]\s*/, "");

/** Our event for this name made since `since` and recorded nowhere, if any. */
export async function findUnrecordedEvent(
  guild: string,
  name: string,
  since: Date,
): Promise<string | null> {
  const events = await botFetch<ScheduledEvent[]>(`/guilds/${guild}/scheduled-events`);
  if (!events?.length) return null;
  const recorded = await recordedIds();
  const found = events.find(
    (event) =>
      event.creator?.bot !== false &&
      withoutPrefix(event.name) === withoutPrefix(name) &&
      madeAt(event.id) >= since.getTime() &&
      !recorded.has(event.id),
  );
  return found?.id ?? null;
}

/** The earliest first sighting of an entry's rows, the lower bound of the search. */
export const firstSeen = (rows: { row: { firstSeenAt: Date } }[]) =>
  new Date(Math.min(...rows.map(({ row }) => row.firstSeenAt.getTime())));
