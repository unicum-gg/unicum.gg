import { eq } from "drizzle-orm";
import type { APIEmbed } from "discord-api-types/v10";
import {
  BRAND_COLOR_INT,
  CHAT_MODEL_NAMES,
  ChatModelChoice,
  ChatFeedback,
  ChatTier,
  USD_MICROS,
  chatConversation,
  chatMessage,
  env,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { toDiscordMarkdown } from "./discord-markdown";
import {
  createForumPost,
  forumTagIds,
  postChannelEmbed,
  postChannelEmbedId,
  setForumPostTags,
  setOwnReaction,
} from "@unicum.gg/core/discord";

/** The reaction each verdict puts on the logged answer. */
const FEEDBACK_EMOJI: Record<ChatFeedback, string> = {
  [ChatFeedback.Up]: "👍",
  [ChatFeedback.Down]: "👎",
};

/**
 * Show a reader's verdict on the answer's Discord message: the matching
 * reaction on, the other off (none for a verdict withdrawn). Best-effort, like
 * the rest of the log.
 */
export async function reactToChatFeedback(
  threadId: string,
  messageId: string,
  feedback: ChatFeedback | null,
): Promise<void> {
  for (const [value, emoji] of Object.entries(FEEDBACK_EMOJI)) {
    await setOwnReaction(threadId, messageId, emoji, value === feedback);
  }
}

/** Remember which Discord message an answer was logged as, and show a verdict
 * the reader gave before the log was posted. */
async function linkAnswer(answerId: string, threadId: string, messageId: string | null): Promise<void> {
  if (!messageId) return;
  const [row] = await db
    .update(chatMessage)
    .set({ discordMessageId: messageId })
    .where(eq(chatMessage.id, answerId))
    .returning({ feedback: chatMessage.feedback });
  if (row?.feedback === ChatFeedback.Up || row?.feedback === ChatFeedback.Down) {
    await reactToChatFeedback(threadId, messageId, row.feedback);
  }
}

/**
 * Every chat exchange, posted to a private Discord forum so the people running
 * the site read what is asked: the questions the assistant failed on are what
 * the prompt, the tools and the choice of models are changed for. The privacy
 * policy says so, which is what makes posting them honest.
 *
 * One forum post per conversation, titled by its first question and tagged by
 * model, each later exchange a message in it, so a conversation reads as one
 * thread. Embeds rather than plain messages, because embed text never pings: a
 * question containing `@everyone` stays text. Best-effort and after the answer
 * is saved, so Discord being down never costs a reader their answer.
 */

/** Discord's own limits. */
const POST_NAME_MAX = 100;
const DESCRIPTION_MAX = 4096;
const FIELD_MAX = 1024;

/** The forum's tags, by the names it was created with. */
const INCOMPLETE_TAG = "Did not finish";
const TAGS_TTL_MS = 60 * 60 * 1000;

declare global {
  var __chatForumTags: { tags: Map<string, string>; at: number } | undefined;
}

async function tags(forumId: string): Promise<Map<string, string>> {
  const cached = globalThis.__chatForumTags;
  if (cached && Date.now() - cached.at < TAGS_TTL_MS) return cached.tags;
  const fresh = await forumTagIds(forumId);
  globalThis.__chatForumTags = { tags: fresh, at: Date.now() };
  return fresh;
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export type ChatExchangeLog = {
  conversationId: string;
  /** The stored answer's id, which its verdict is recorded on. */
  answerId: string;
  nickname: string;
  region: string;
  tier: ChatTier;
  choice: ChatModelChoice | null;
  /** The provider's id of the model that answered. */
  model: string;
  question: string;
  answer: string;
  /** Tool names in the order they were called. */
  tools: string[];
  inputTokens: number;
  outputTokens: number;
  costMicros: number;
  /** The answer ended early (an error or the reader stopping it). */
  incomplete: boolean;
};

/** The player's turn: their question, under their nickname. */
function questionEmbed(log: ChatExchangeLog): APIEmbed {
  return {
    author: { name: `${log.nickname} (${log.region.toUpperCase()})` },
    description: clip(log.question, DESCRIPTION_MAX),
    timestamp: new Date().toISOString(),
  };
}

/** The assistant's turn: the answer under the model's name, then what it read
 * and what it cost. */
function answerEmbed(log: ChatExchangeLog, name: string): APIEmbed {
  return {
    color: log.incomplete ? 0xef4444 : BRAND_COLOR_INT,
    author: { name: `${name} (${log.model})` },
    description: clip(toDiscordMarkdown(log.answer) || "(no answer)", DESCRIPTION_MAX),
    fields: [
      {
        name: "Cost",
        value: `$${(log.costMicros / USD_MICROS).toFixed(4)}, ${log.inputTokens} in / ${log.outputTokens} out`,
        inline: true,
      },
      { name: "Tools", value: clip(log.tools.join(", ") || "none", FIELD_MAX), inline: true },
      ...(log.incomplete ? [{ name: "Status", value: INCOMPLETE_TAG, inline: true }] : []),
    ],
  };
}

export async function postChatExchange(log: ChatExchangeLog): Promise<void> {
  const forumId = env.DISCORD_CHAT_LOG_CHANNEL_ID;
  if (!forumId) return;
  const name =
    log.tier === ChatTier.Free
      ? CHAT_MODEL_NAMES.free
      : CHAT_MODEL_NAMES[log.choice ?? ChatModelChoice.Standard];
  const question = questionEmbed(log);
  const answer = answerEmbed(log, name);

  const [row] = await db
    .select({ threadId: chatConversation.discordThreadId })
    .from(chatConversation)
    .where(eq(chatConversation.id, log.conversationId));

  // A later exchange joins the conversation's post, one message per speaker.
  // If that post is gone (deleted by hand), a new one is opened below rather
  // than losing the log.
  if (row?.threadId && (await postChannelEmbed(row.threadId, question))) {
    await linkAnswer(log.answerId, row.threadId, await postChannelEmbedId(row.threadId, answer));
    if (log.incomplete) {
      const tagIds = await tags(forumId);
      const incomplete = tagIds.get(INCOMPLETE_TAG);
      const model = tagIds.get(name);
      if (incomplete) {
        await setForumPostTags(row.threadId, [model, incomplete].filter((t): t is string => !!t));
      }
    }
    return;
  }

  const tagIds = await tags(forumId);
  const applied = [tagIds.get(name), log.incomplete ? tagIds.get(INCOMPLETE_TAG) : undefined].filter(
    (t): t is string => !!t,
  );
  // The post opens on the player's question; the answer follows inside it.
  const threadId = await createForumPost(
    forumId,
    clip(`${log.nickname}: ${log.question.replace(/\s+/g, " ")}`, POST_NAME_MAX),
    question,
    applied,
  );
  if (!threadId) {
    console.warn("[chat] posting the exchange to Discord failed");
    return;
  }
  await linkAnswer(log.answerId, threadId, await postChannelEmbedId(threadId, answer));
  await db
    .update(chatConversation)
    .set({ discordThreadId: threadId })
    .where(eq(chatConversation.id, log.conversationId));
}
