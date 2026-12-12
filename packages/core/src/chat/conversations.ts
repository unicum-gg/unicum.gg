import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import {
  CHAT_CONVERSATIONS_LIMIT,
  type ChatFeedback,
  chatConversation,
  chatMessage,
  type ChatConversationRow,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";

/**
 * Stored conversations. Every read and write is scoped by the owner's user id
 * in the same statement, so a conversation id guessed or leaked from another
 * account answers as if it did not exist.
 */

/** A stored message, in the AI SDK's `UIMessage` shape. */
export type StoredChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  parts: unknown[];
  /** What the page shows beside the parts (the reader's verdict). */
  metadata?: Record<string, unknown>;
};

export type ChatConversationSummary = Pick<
  ChatConversationRow,
  "id" | "title" | "region" | "createdAt" | "updatedAt"
>;

export async function listConversations(userId: string): Promise<ChatConversationSummary[]> {
  return db
    .select({
      id: chatConversation.id,
      title: chatConversation.title,
      region: chatConversation.region,
      createdAt: chatConversation.createdAt,
      updatedAt: chatConversation.updatedAt,
    })
    .from(chatConversation)
    .where(eq(chatConversation.userId, userId))
    .orderBy(desc(chatConversation.updatedAt))
    .limit(CHAT_CONVERSATIONS_LIMIT);
}

export async function getConversation(
  userId: string,
  id: string,
): Promise<(ChatConversationSummary & { messages: StoredChatMessage[] }) | null> {
  const [conversation] = await db
    .select({
      id: chatConversation.id,
      title: chatConversation.title,
      region: chatConversation.region,
      createdAt: chatConversation.createdAt,
      updatedAt: chatConversation.updatedAt,
    })
    .from(chatConversation)
    .where(and(eq(chatConversation.id, id), eq(chatConversation.userId, userId)));
  if (!conversation) return null;
  const messages = await db
    .select({
      id: chatMessage.id,
      role: chatMessage.role,
      parts: chatMessage.parts,
      feedback: chatMessage.feedback,
    })
    .from(chatMessage)
    .where(eq(chatMessage.conversationId, id))
    .orderBy(asc(chatMessage.createdAt), asc(chatMessage.id));
  return {
    ...conversation,
    messages: messages.map((m) => ({
      id: m.id,
      role: m.role as StoredChatMessage["role"],
      parts: m.parts as unknown[],
      ...(m.feedback ? { metadata: { feedback: m.feedback } } : {}),
    })),
  };
}

/** Create the conversation if it is new, refuse it if it is someone else's. */
export async function ensureConversation(opts: {
  userId: string;
  id: string;
  region: string;
  title: string;
}): Promise<boolean> {
  await db
    .insert(chatConversation)
    .values({ id: opts.id, userId: opts.userId, region: opts.region, title: opts.title })
    .onConflictDoNothing({ target: chatConversation.id });
  const [owner] = await db
    .select({ userId: chatConversation.userId })
    .from(chatConversation)
    .where(eq(chatConversation.id, opts.id));
  return owner?.userId === opts.userId;
}

/** Append messages, and move the conversation to the top of the list. */
export async function appendMessages(
  conversationId: string,
  messages: StoredChatMessage[],
): Promise<void> {
  if (messages.length === 0) return;
  await db.transaction(async (tx) => {
    // Inserted one after the other with growing timestamps, so a reload reads
    // them back in the order they were said even inside one statement's
    // `now()`.
    const base = Date.now();
    await tx
      .insert(chatMessage)
      .values(
        messages.map((m, i) => ({
          // A message with no id of its own gets one: an empty id is a
          // duplicate of the last empty one, and the conflict below would drop
          // it without a word.
          id: m.id || randomUUID(),
          conversationId,
          role: m.role,
          parts: m.parts,
          createdAt: new Date(base + i),
        })),
      )
      .onConflictDoNothing({ target: chatMessage.id });
    await tx
      .update(chatConversation)
      .set({ updatedAt: sql`now()` })
      .where(eq(chatConversation.id, conversationId));
  });
}

export async function renameConversation(userId: string, id: string, title: string): Promise<boolean> {
  const rows = await db
    .update(chatConversation)
    .set({ title })
    .where(and(eq(chatConversation.id, id), eq(chatConversation.userId, userId)))
    .returning({ id: chatConversation.id });
  return rows.length > 0;
}

/** Delete a conversation and its messages. Its usage rows stay, see
 * `chatUsage`. */
export async function deleteConversation(userId: string, id: string): Promise<boolean> {
  const rows = await db
    .delete(chatConversation)
    .where(and(eq(chatConversation.id, id), eq(chatConversation.userId, userId)))
    .returning({ id: chatConversation.id });
  return rows.length > 0;
}

/**
 * Drop a conversation's messages from one message on, that one included: what
 * editing a question and asking again for an answer both start from. The
 * owner is checked in the same statement, and an id the conversation does not
 * hold removes nothing. What was spent on the dropped answers stays spent.
 */
export async function truncateConversation(
  userId: string,
  conversationId: string,
  fromMessageId: string,
): Promise<void> {
  const owned = db
    .select({ id: chatConversation.id })
    .from(chatConversation)
    .where(and(eq(chatConversation.id, conversationId), eq(chatConversation.userId, userId)));
  const [from] = await db
    .select({ createdAt: chatMessage.createdAt })
    .from(chatMessage)
    .where(
      and(
        eq(chatMessage.id, fromMessageId),
        eq(chatMessage.conversationId, conversationId),
        inArray(chatMessage.conversationId, owned),
      ),
    );
  if (!from) return;
  await db
    .delete(chatMessage)
    .where(and(eq(chatMessage.conversationId, conversationId), gte(chatMessage.createdAt, from.createdAt)));
}

/**
 * Record a reader's verdict on one of their conversation's answers, and answer
 * with where the answer was logged on Discord so the caller can react there.
 * Null when the answer is not theirs or not an answer.
 */
export async function setAnswerFeedback(
  userId: string,
  conversationId: string,
  messageId: string,
  feedback: ChatFeedback | null,
): Promise<{ threadId: string | null; discordMessageId: string | null } | null> {
  const [conversation] = await db
    .select({ threadId: chatConversation.discordThreadId })
    .from(chatConversation)
    .where(and(eq(chatConversation.id, conversationId), eq(chatConversation.userId, userId)));
  if (!conversation) return null;
  const [row] = await db
    .update(chatMessage)
    .set({ feedback })
    .where(
      and(
        eq(chatMessage.id, messageId),
        eq(chatMessage.conversationId, conversationId),
        eq(chatMessage.role, "assistant"),
      ),
    )
    .returning({ discordMessageId: chatMessage.discordMessageId });
  if (!row) return null;
  return { threadId: conversation.threadId, discordMessageId: row.discordMessageId };
}
