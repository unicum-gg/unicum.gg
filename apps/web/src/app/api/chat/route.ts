import { headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  CHAT_MAX_INPUT_CHARS,
  CHAT_MODEL_SPECS,
  CHAT_SUPPORTER_MODELS,
  ChatModelChoice,
  ChatOffer,
  ChatTier,
  isChatModelChoice,
} from "@unicum.gg/shared";
import { isRegion, Region } from "@unicum.gg/wargaming";
import { auth } from "@unicum.gg/core/auth";
import { stepWorstCaseMicros } from "@unicum.gg/core/chat/budget";
import {
  ensureConversation,
  getConversation,
  truncateConversation,
} from "@unicum.gg/core/chat/conversations";
import { chatCreditBalance } from "@unicum.gg/core/chat/credits";
import { ChatOutcome, recordChatOutcome } from "@unicum.gg/core/chat/health";
import { chatOffersFor } from "@unicum.gg/core/chat/offers";
import { resolveChatModel } from "@unicum.gg/core/chat/models";
import { BillingMeter } from "@unicum.gg/core/chat/provider";
import { acquireChatLock, freeQuota, freeQuotaLeft, releaseChatLock } from "@unicum.gg/core/chat/usage";
import { DEFAULT_LOCALE, isLocale } from "@/lib/translations";
import { wgIdentityFromEmail } from "@/lib/wg-session";
import {
  type ChatUIMessage,
  firstStepInputUpper,
  streamAnswer,
  toModelMessages,
  trimHistory,
} from "@/services/chat/answer";
import { offeredIn } from "@/services/chat/offer";
import { getModVersions, publishedMods } from "@/services/mod/versions";
import { chatSystemPrompt } from "@/services/chat/prompt";
import { chatTools } from "@/services/chat/tools";

// Per-session and streamed.
export const dynamic = "force-dynamic";

/** What the page sends: the conversation, the one new question, and where the
 * reader is. Never the history: that is read back from the database, so a
 * reader cannot hand the model a forged answer or a forged tool result. */
type ChatRequest = {
  id?: unknown;
  message?: unknown;
  region?: unknown;
  locale?: unknown;
  /** "free", or a supporter's model choice. */
  model?: unknown;
  /** A stored message to restart the conversation from (an edited question,
   * or a question asked again): it and everything after it are dropped. */
  replaceFrom?: unknown;
};

const ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

function fail(error: string, status: number): Response {
  return NextResponse.json({ error }, { status, headers: { "cache-control": "no-store" } });
}

/** The question's text, when the message is a well-formed user text message. */
function questionText(message: unknown): string | null {
  const m = message as { role?: unknown; parts?: unknown; id?: unknown };
  if (m?.role !== "user" || typeof m.id !== "string" || !ID_PATTERN.test(m.id)) return null;
  if (!Array.isArray(m.parts) || m.parts.length === 0) return null;
  const texts: string[] = [];
  for (const part of m.parts as { type?: unknown; text?: unknown }[]) {
    if (part?.type !== "text" || typeof part.text !== "string") return null;
    texts.push(part.text);
  }
  const text = texts.join("\n").trim();
  return text.length > 0 && text.length <= CHAT_MAX_INPUT_CHARS ? text : null;
}

/**
 * The AI chat's one write: ask a question, stream the answer. Internal (no
 * OpenAPI block): it is about one session, and it spends that account's quota.
 */
export async function POST(request: Request): Promise<Response> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return fail("not_logged_in", 401);
  const userId = session.user.id;

  let body: ChatRequest;
  try {
    body = (await request.json()) as ChatRequest;
  } catch {
    return fail("invalid_body", 400);
  }
  const conversationId = typeof body.id === "string" && ID_PATTERN.test(body.id) ? body.id : null;
  const text = questionText(body.message);
  if (!conversationId || !text) return fail("invalid_message", 400);
  const region: Region =
    typeof body.region === "string" && isRegion(body.region) ? body.region : Region.EU;
  const locale = typeof body.locale === "string" && isLocale(body.locale) ? body.locale : DEFAULT_LOCALE;
  const tier = isChatModelChoice(body.model) ? ChatTier.Supporter : ChatTier.Free;
  const choice = isChatModelChoice(body.model) ? body.model : ChatModelChoice.Standard;

  if (!(await acquireChatLock(userId))) return fail("busy", 409);
  // From here every early return must free the slot; a started answer frees it
  // itself when it settles.
  const release = (error: string, status: number) => {
    void releaseChatLock(userId).catch(() => null);
    return fail(error, status);
  };

  try {
    if (tier === ChatTier.Free) {
      const quota = await freeQuota(userId);
      // Which limit was reached decides when it comes back, so the two are
      // told apart: a day's runs out at midnight UTC, a month's on the 1st.
      if (quota.usedMonth >= quota.limitMonth) return release("quota_exhausted", 402);
      if (!freeQuotaLeft(quota)) return release("quota_daily", 402);
    }

    if (
      !(await ensureConversation({ userId, id: conversationId, region, title: text.slice(0, 80) }))
    ) {
      return release("not_found", 404);
    }
    // Editing a question or asking for another answer: the conversation
    // restarts from that message, the new question taking its place.
    if (typeof body.replaceFrom === "string" && body.replaceFrom.length <= 64) {
      await truncateConversation(userId, conversationId, body.replaceFrom);
    }
    const stored = await getConversation(userId, conversationId);
    const question = body.message as ChatUIMessage;
    const messages = trimHistory([...((stored?.messages ?? []) as ChatUIMessage[]), question]);

    const identity = wgIdentityFromEmail(session.user.email);
    const web = tier === ChatTier.Supporter && CHAT_MODEL_SPECS[CHAT_SUPPORTER_MODELS[choice]].web;
    const system = chatSystemPrompt({
      locale,
      region,
      account: identity ? { nickname: session.user.name, region: identity.region } : null,
      now: new Date(),
      web,
    });
    // Read against the whole stored conversation rather than the trimmed
    // history, so an offer made long ago is still not made again.
    const offered = offeredIn((stored?.messages ?? []) as ChatUIMessage[]);
    const offers = (await chatOffersFor(userId).catch(() => [])).filter((o) => !offered.has(o));
    const mods = offers.includes(ChatOffer.Mods)
      ? await getModVersions()
          .then((versions) => publishedMods(versions).map((mod) => mod.key))
          .catch(() => [])
      : [];
    const { tools, active, repair } = chatTools(locale, { web, cookie: request.headers.get("cookie"), offers, mods });

    let creditMicros = 0;
    if (tier === ChatTier.Supporter) {
      creditMicros = (await chatCreditBalance(userId)).micros;
      const firstStep = stepWorstCaseMicros(
        CHAT_SUPPORTER_MODELS[choice],
        firstStepInputUpper(system, tools, active(), messages),
      );
      if (creditMicros < firstStep) return release("insufficient_credit", 402);
    }

    const meter = new BillingMeter();
    const resolved = await resolveChatModel({ tier, choice, userId, meter });
    if (!resolved) {
      void recordChatOutcome(ChatOutcome.Unavailable, tier);
      return release("unavailable", 503);
    }

    return streamAnswer({
      userId,
      conversationId,
      tier,
      resolved,
      meter,
      system,
      tools,
      activeTools: active,
      repairToolCall: repair,
      messages,
      modelMessages: await toModelMessages(messages, tools),
      question,
      creditMicros,
      log: {
        nickname: session.user.name,
        region: identity?.region ?? region,
        choice: tier === ChatTier.Supporter ? choice : null,
        question: text,
      },
    });
  } catch (err) {
    console.error("[chat] request failed:", err);
    void recordChatOutcome(ChatOutcome.Failed, tier, err);
    return release("server_error", 500);
  }
}
