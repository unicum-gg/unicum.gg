import {
  index,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

/** What happened, which decides the sentence a notification is read as. */
export enum NotificationKind {
  /** Something the reader wrote passed moderation and is now on the page. */
  CommentPublished = "comment_published",
  /** Somebody else's comment was published under a battle the reader
   * recorded a replay of. */
  ReplayComment = "replay_comment",
  /** A renewal of the reader's monthly pledge was declined. Stripe retries it
   * and their perks stay on meanwhile, so the point is to get the card
   * updated before it gives up. */
  PaymentFailed = "payment_failed",
}

/** Where the thing being talked about lives. */
export enum NotificationSubject {
  Battle = "battle",
  Tank = "tank",
  Map = "map",
  /** The reader's own pledge, on the support page. */
  Support = "support",
}

/**
 * What a notification needs to be drawn and followed, frozen at the moment it
 * was raised: the comment can be taken down and the vehicle renamed, and the
 * notification still says what was true when it arrived.
 */
export type NotificationPayload = {
  subject: NotificationSubject;
  /** Site path the notification leads to, without its language prefix, so
   * the reader lands on the copy in their own language. */
  path: string;
  /** The arena id for a battle or a map (named in the reader's language from
   * `game/maps`), the vehicle's name for a tank (a proper noun, never
   * translated). Null when the catalogue could not resolve it. */
  name: string | null;
  /** The first words of the comment, so a reader with several knows which. */
  excerpt: string;
  /** Who wrote it, on a replay comment. */
  by?: string;
};

/**
 * What the site has to tell a signed-in account.
 *
 * The record behind the bell in the top bar. A Discord message goes out beside
 * it when the account has linked Discord, but that message is a courtesy that
 * can fail in a dozen ordinary ways (no shared server, closed DMs), so this
 * row is what the reader can always come back to.
 *
 * Global rather than per region: it hangs off the login, which has none.
 */
export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    /** Cascades: a notification is the account's, and goes with it. */
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind").$type<NotificationKind>().notNull(),
    payload: jsonb("payload").$type<NotificationPayload>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    /** Null until the reader has opened the list it is in. */
    readAt: timestamp("read_at", { withTimezone: true }),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)],
);

export type NotificationRow = typeof notifications.$inferSelect;
