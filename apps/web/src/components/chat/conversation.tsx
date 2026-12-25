"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { type ReactNode, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  type ChatFeedback,
  ChatModelChoice,
  chatAnswerText,
  isChatFeedback,
  splitChatSuggestions,
  stripChatMarkup,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { useTranslation } from "@/hooks/use-translation";
import { ChatQuota } from "@/services/analytics/events";
import type { ChatUIMessage } from "@/services/chat/answer";
import { ChatComposer, type ChatChoice, type FreeLock } from "./composer";
import { ChatMessage, ChatThinking, questionOf } from "./message";
import { AnswerActions, QuestionActions, QuestionEditor } from "./message-actions";
import { useChatExamples } from "./examples";
import { ChatPackDialog } from "./pack-dialog";
import { reportChatQuota } from "./quota-analytics";
import { NeedsWebCard } from "./needs-web";
import { ChatStage, ChatSuggestions } from "./shell";

/** The server's refusal codes (see `app/api/chat/route.ts`), each with its
 * own sentence. Anything else reads as a generic failure. */
const KNOWN_ERRORS = [
  "busy",
  "quota_exhausted",
  "quota_daily",
  "insufficient_credit",
  "unavailable",
  "not_logged_in",
] as const;
type KnownError = (typeof KNOWN_ERRORS)[number];

/** Spelled out so every key the panel renders is greppable. */
const ERROR_KEYS: Record<KnownError | "generic", string> = {
  busy: "error-busy",
  quota_exhausted: "error-quota-exhausted",
  quota_daily: "error-quota-daily",
  insufficient_credit: "error-insufficient-credit",
  unavailable: "error-unavailable",
  not_logged_in: "error-not-logged-in",
  generic: "error-generic",
};

/** The refusals that are a limit reached, each as the quota analytics reports. */
const QUOTA_OF: Partial<Record<KnownError, ChatQuota>> = {
  quota_daily: ChatQuota.Daily,
  quota_exhausted: ChatQuota.Monthly,
  insufficient_credit: ChatQuota.Credit,
};

function errorCode(error: Error | undefined): KnownError | "generic" | null {
  if (!error) return null;
  try {
    const code = (JSON.parse(error.message) as { error?: string }).error;
    return (KNOWN_ERRORS as readonly string[]).includes(code ?? "") ? (code as KnownError) : "generic";
  } catch {
    return "generic";
  }
}

export function ChatConversation({
  id,
  initialMessages,
  choice,
  onChoice,
  freeAvailable,
  freeLock,
  paidAvailable,
  region,
  locale,
  onFirstMessage,
  onSettled,
  autoSend,
  initialDraft,
  below,
}: {
  id: string;
  initialMessages: ChatUIMessage[];
  choice: ChatChoice;
  onChoice: (choice: ChatChoice) => void;
  freeAvailable: boolean;
  freeLock?: FreeLock;
  paidAvailable: boolean;
  region: Region;
  locale: string;
  /** Called when a new conversation receives its first question. */
  onFirstMessage: (question: string) => void;
  /** Called when an answer ends, so the quota and the list refresh. */
  onSettled: () => void;
  /** A question to send as soon as the conversation mounts: the one a reader
   * typed before being asked to sign in. */
  autoSend?: string | null;
  /** What the input starts with: a question a link to the chat carried. */
  initialDraft?: string;
  /** Under the input: the allowance and the disclaimer. */
  below?: ReactNode;
}) {
  const { t } = useTranslation("components/chat/conversation");
  // Only the new question travels: the server reads the history back from
  // the database. The model, server and language ride on each send (below),
  // so switching any of them mid-conversation applies to the next question.
  const transport = useMemo(
    () =>
      new DefaultChatTransport<ChatUIMessage>({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ messages, id: chatId, body }) => ({
          body: { ...body, id: chatId, message: messages.at(-1) },
        }),
      }),
    [],
  );

  const { messages, sendMessage, setMessages, status, stop, error, clearError } = useChat<ChatUIMessage>({
    id,
    messages: initialMessages,
    transport,
    onFinish: onSettled,
    onError: onSettled,
  });

  const busy = status === "submitted" || status === "streaming";
  // The page is what scrolls, and the input sits on its bottom edge, so the
  // newest words are followed by scrolling the window to its end.
  const started = messages.length > 0;
  useEffect(() => {
    if (started) window.scrollTo({ top: document.documentElement.scrollHeight });
  }, [started, messages, status]);

  const send = (text: string) => {
    clearError();
    if (messages.length === 0) onFirstMessage(text);
    void sendMessage({ text }, { body: { model: choice, region, locale } });
  };

  // Ask again from the question at `index`, with `text` in its place: an
  // edited question, or the same one for another answer. The page drops what
  // followed it at once and the server does the same in the stored copy.
  const [editing, setEditing] = useState<number | null>(null);
  const resend = (index: number, text: string, model: ChatChoice = choice) => {
    const from = messages[index];
    if (!from || busy) return;
    clearError();
    setEditing(null);
    setMessages(messages.slice(0, index));
    void sendMessage({ text }, { body: { model, region, locale, replaceFrom: from.id } });
  };
  const lastQuestion = messages.findLastIndex((m) => m.role === "user");

  // A verdict on an answer, kept on the message so it survives a rerender.
  const sendFeedback = async (messageId: string, value: ChatFeedback | null) => {
    const res = await fetch(`/api/chat/conversations/${encodeURIComponent(id)}/feedback`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messageId, feedback: value }),
    }).catch(() => null);
    if (!res?.ok) return false;
    setMessages((all) =>
      all.map((m) => (m.id === messageId ? { ...m, metadata: { ...m.metadata, feedback: value ?? undefined } } : m)),
    );
    return true;
  };

  // Once, on mount: an effect event so the send it fires reads this render's
  // model and server without re-running when they change.
  const sendPending = useEffectEvent((text: string) => send(text));
  const autoSent = useRef(false);
  useEffect(() => {
    if (!autoSend || autoSent.current) return;
    autoSent.current = true;
    sendPending(autoSend);
  }, [autoSend]);

  const code = errorCode(error);
  // Once per refusal: a new error object is a new question refused. This is
  // the moment a pack is worth offering, so it is the one counted.
  useEffect(() => {
    const refused = errorCode(error);
    const quota = refused && refused !== "generic" ? QUOTA_OF[refused] : undefined;
    if (quota) reportChatQuota(quota);
  }, [error]);
  const waiting =
    status === "submitted" || (status === "streaming" && messages.at(-1)?.role === "user");
  const examples = useChatExamples();
  const empty = messages.length === 0;
  const [draft, setDraft] = useState(initialDraft ?? "");
  const input = useRef<HTMLTextAreaElement>(null);
  // A suggestion fills the input rather than sending, so it can be edited, and
  // puts the caret at its end so Enter sends it as is.
  const fill = (text: string) => {
    setDraft(text);
    requestAnimationFrame(() => {
      const el = input.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(text.length, text.length);
    });
  };
  // The examples while nothing has been asked, then what the last answer
  // offered to ask next; nothing while an answer is being written.
  const last = messages.at(-1);
  const next = empty
    ? examples
    : !busy && last?.role === "assistant"
      ? splitChatSuggestions(chatAnswerText(last.parts)).suggestions
      : [];

  return (
    <ChatStage
      empty={empty}
      thread={
        <>
          {messages.map((m, i) => (
            <ChatMessage
              key={m.id}
              message={m}
              live={busy && i === messages.length - 1}
              answered={messages[i + 1]?.role === "user" ? questionOf(messages[i + 1]) : undefined}
              onAnswer={!busy && i === messages.length - 1 ? send : undefined}
              editor={
                editing === i ? (
                  <QuestionEditor
                    initial={questionOf(m)}
                    onCancel={() => setEditing(null)}
                    onSubmit={(text) => resend(i, text)}
                  />
                ) : undefined
              }
              extra={
                !busy &&
                i === messages.length - 1 &&
                m.role === "assistant" &&
                lastQuestion >= 0 &&
                splitChatSuggestions(chatAnswerText(m.parts)).needsWeb ? (
                  <NeedsWebCard
                    canUsePaid={paidAvailable}
                    onAskWithWeb={() => {
                      onChoice(ChatModelChoice.Standard);
                      resend(lastQuestion, questionOf(messages[lastQuestion]), ChatModelChoice.Standard);
                    }}
                  />
                ) : undefined
              }
              actions={
                busy ? null : m.role === "user" ? (
                  <QuestionActions text={questionOf(m)} onEdit={() => setEditing(i)} />
                ) : (
                  <AnswerActions
                    text={stripChatMarkup(splitChatSuggestions(chatAnswerText(m.parts)).body)}
                    feedback={isChatFeedback(m.metadata?.feedback) ? m.metadata.feedback : null}
                    onFeedback={(value) => sendFeedback(m.id, value)}
                    onRegenerate={
                      i === messages.length - 1 && lastQuestion >= 0
                        ? () => resend(lastQuestion, questionOf(messages[lastQuestion]))
                        : undefined
                    }
                  />
                )
              }
            />
          ))}
          {waiting && <ChatThinking />}
          {code && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-500">
              <p>{t(ERROR_KEYS[code])}</p>
              {/* A limit reached is the one refusal a pack answers, so the
                  way to buy one sits in the refusal rather than below it. */}
              {code !== "generic" && QUOTA_OF[code] && (
                <ChatPackDialog>
                  <button type="button" className="shrink-0 font-medium text-brand hover:underline">
                    {t("buy-usage")}
                  </button>
                </ChatPackDialog>
              )}
            </div>
          )}
        </>
      }
      composer={
        <ChatComposer
          choice={choice}
          onChoice={onChoice}
          freeAvailable={freeAvailable}
          freeLock={freeLock}
          paidAvailable={paidAvailable}
          busy={busy}
          disabled={!freeAvailable && !paidAvailable}
          large={empty}
          value={draft}
          onValueChange={setDraft}
          inputRef={input}
          onSend={send}
          onStop={() => void stop()}
        />
      }
      // The opening examples are whole questions and send at once; the
      // follow-ups after an answer fill the input, to be edited or sent.
      suggestions={
        next.length > 0 && <ChatSuggestions examples={next} onPick={empty ? send : fill} />
      }
      below={below}
    />
  );
}

