import {
  bigint,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import type { ChatTier } from "../../chat";

/**
 * One conversation of the AI chat. Global like the auth tables: it hangs off
 * the login, and the region it was held about is a column rather than a table
 * prefix, since one conversation can move between servers.
 */
export const chatConversation = pgTable(
  "chat_conversation",
  {
    /** A UUID made by the server when the first message arrives. */
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Set from the first question, editable by the owner. */
    title: text("title"),
    /** The server the reader was browsing when they asked. */
    region: text("region").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    /** Moves on every message, which is what the sidebar sorts on. */
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    /** The private Discord forum post the conversation is logged to (see
     * `core/chat/discord-log`), null until its first exchange is posted. */
    discordThreadId: text("discord_thread_id"),
  },
  (t) => [index("chat_conversation_user_idx").on(t.userId, t.updatedAt)],
);

/**
 * One message, stored in the AI SDK's `UIMessage` shape (`parts`), so a
 * conversation reloads exactly as it streamed, tool calls included.
 *
 * An assistant message also carries what it cost: the tier it was drawn from,
 * the model, the tokens summed over every step, and the amount the provider
 * billed. Those are the meter both quotas are read from, so a message is never
 * deleted on its own: deleting a conversation removes its text and keeps a
 * usage row (see `chatUsage`).
 */
export const chatMessage = pgTable(
  "chat_message",
  {
    id: text("id").primaryKey(),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => chatConversation.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    parts: jsonb("parts").notNull(),
    /** The reader's verdict on an answer: `ChatFeedback`, null for none. */
    feedback: text("feedback"),
    /** The Discord message this answer was logged as, the verdict's target. */
    discordMessageId: text("discord_message_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("chat_message_conversation_idx").on(t.conversationId, t.createdAt)],
);

/**
 * What every answer consumed, kept apart from the text so the meter survives
 * a conversation being deleted: a reader could otherwise reset their free
 * quota by deleting what they asked.
 */
export const chatUsage = pgTable(
  "chat_usage",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tier: text("tier").$type<ChatTier>().notNull(),
    /** The model that answered (the last one tried, when one fell back). */
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    cachedTokens: integer("cached_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    /** What the provider billed, micro-dollars. Zero on a free model. */
    costMicros: bigint("cost_micros", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("chat_usage_user_idx").on(t.userId, t.tier, t.createdAt)],
);

/** Where a credit came from. */
export enum ChatCreditSource {
  /** A monthly pledge's renewal: the month's allowance, replaced by the next
   * one with nothing carried over. */
  Subscription = "subscription",
  /** A one-off donation: one month's allowance. */
  Support = "support",
  /** A chat pack. */
  Pack = "pack",
  /** Granted by hand (a moderator, a giveaway). */
  Manual = "manual",
}

/**
 * Paid-model credit, one row per payment. Spent oldest-expiry first, so a
 * credit about to lapse is used before a fresh one.
 *
 * `chargeId` makes the grant idempotent (Stripe redelivers webhooks), and is
 * how a refund finds the credit to take back.
 */
export const chatCredit = pgTable(
  "chat_credit",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    source: text("source").$type<ChatCreditSource>().notNull(),
    chargeId: text("charge_id").unique(),
    grantedMicros: bigint("granted_micros", { mode: "number" }).notNull(),
    remainingMicros: bigint("remaining_micros", { mode: "number" }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("chat_credit_user_idx").on(t.userId, t.expiresAt)],
);

/**
 * One answer in flight per account. The credit check reserves a request's
 * worst case against the balance, and that holds only if no second request is
 * spending the same balance at the same time. A row in Postgres rather than a
 * Redis key, because the Redis client fails open and this must not.
 */
export const chatInflight = pgTable("chat_inflight", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** The lock is free once this has passed, so a crashed request frees it. */
  until: timestamp("until", { withTimezone: true }).notNull(),
});

export type ChatConversationRow = typeof chatConversation.$inferSelect;
export type ChatMessageRow = typeof chatMessage.$inferSelect;
