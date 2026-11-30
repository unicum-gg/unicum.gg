import { and, count, desc, eq, isNull } from "drizzle-orm";
import {
  APP_IDENTITY,
  type NotificationKind,
  type NotificationPayload,
  notifications,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";

/**
 * The bell's record: what the site has to tell a signed-in account.
 *
 * Raised beside the Discord messages the moderation queues already send, never
 * instead of them. A Discord message reaches a reader wherever they are but
 * only when they linked Discord and share a server with the bot; this row
 * reaches everybody, the next time they open the site. So both go out, and
 * neither may hold up the moderator's press that raised them.
 */

/** How much of a comment rides on its notification: enough to say which one
 * it is, short enough to sit on one line of the list. */
const EXCERPT_LENGTH = 140;

/** The newest notifications a reader is shown. Older ones stay in the table
 * and simply fall off the end of the list. */
export const NOTIFICATIONS_SHOWN = 30;

export type RaisedNotification = {
  userId: string;
  kind: NotificationKind;
  payload: NotificationPayload;
};

/** One notification as the reader is shown it. */
export type ReaderNotification = {
  id: number;
  kind: NotificationKind;
  payload: NotificationPayload;
  createdAt: Date;
  read: boolean;
};

/** The first words of what somebody wrote, on one line. */
export function excerptOf(body: string | null | undefined): string {
  const flat = (body ?? "").replace(/\s+/g, " ").trim();
  return flat.length > EXCERPT_LENGTH
    ? `${flat.slice(0, EXCERPT_LENGTH - 1).trimEnd()}…`
    : flat;
}

/**
 * A notification stores where it leads as a site path, without the origin and
 * without a language, so the bell links inside the site and in the reader's
 * own language. The queues build absolute URLs for their Discord messages, so
 * this takes either.
 */
export function sitePath(url: string): string {
  return url.startsWith(APP_IDENTITY.URL)
    ? url.slice(APP_IDENTITY.URL.length) || "/"
    : url;
}

/**
 * Record notifications. Best-effort like the Discord message beside it: a
 * failed insert is logged and swallowed, since it must never fail the review
 * that raised it.
 */
export async function raiseNotifications(
  rows: RaisedNotification[],
): Promise<void> {
  if (rows.length === 0) return;
  await db
    .insert(notifications)
    .values(rows)
    .catch((err) => console.error("[notifications] not recorded:", err));
}

/** A reader's newest notifications and how many of them are unread. */
export async function notificationsOf(userId: string): Promise<{
  items: ReaderNotification[];
  unread: number;
}> {
  const [rows, [unread]] = await Promise.all([
    db
      .select({
        id: notifications.id,
        kind: notifications.kind,
        payload: notifications.payload,
        createdAt: notifications.createdAt,
        readAt: notifications.readAt,
      })
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(NOTIFICATIONS_SHOWN),
    db
      .select({ n: count() })
      .from(notifications)
      .where(
        and(eq(notifications.userId, userId), isNull(notifications.readAt)),
      ),
  ]);
  return {
    items: rows.map(({ readAt, ...row }) => ({ ...row, read: readAt !== null })),
    unread: unread?.n ?? 0,
  };
}

/**
 * Mark everything the reader has as read. All of it rather than a list of ids:
 * opening the bell shows the newest, and an unread notification that fell off
 * the end of that list would otherwise keep the badge lit with nothing the
 * reader could click to clear it.
 */
export async function markNotificationsRead(userId: string): Promise<void> {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(eq(notifications.userId, userId), isNull(notifications.readAt)),
    );
}
