"use client";

import { UserIcon } from "@phosphor-icons/react";
import { type SourceUrlUIPart, getToolName, isToolUIPart } from "ai";
import {
  CHAT_ASK_TOOL,
  CHAT_OFFER_TOOL,
  CHAT_SILENT_TOOLS,
  type ChatOffer,
  type ChatOfferCall,
  type ChatQuestion,
  chatAnswerText,
  parseChatOffer,
  parseChatQuestion,
  splitChatSuggestions,
} from "@unicum.gg/shared";
import type { ReactNode } from "react";
import { Spinner } from "@/components/ui/spinner";
import APP from "@/constants/app";
import { useTranslation } from "@/hooks/use-translation";
import { PlayerName } from "@/components/entity/player-name";
import { useReaderIdentity } from "@/hooks/use-reader-identity";
import type { ChatUIMessage } from "@/services/chat/answer";
import { ChatMarkdown } from "./markdown";
import { ChatOfferCard } from "./offer";
import { ChatQuestionCard } from "./question";
import { ChatSources } from "./sources";

/** Who said it, above what was said: no bubbles, one reading column. The
 * reader is named the way the site names a player everywhere (`PlayerName`:
 * nickname, clan tag, crests); "You" before they have signed in. */
function Sender({ assistant }: { assistant: boolean }) {
  const { t } = useTranslation("components/chat/message");
  const reader = useReaderIdentity();
  return (
    <div className="flex items-center gap-2 text-sm font-semibold">
      {assistant ? (
        // The site's own mark, an SVG served as is: nothing to optimise.
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/icon.svg" alt="" className="size-5" />
      ) : (
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-fd-muted text-fd-muted-foreground">
          <UserIcon className="size-3" />
        </span>
      )}
      {assistant ? (
        APP.NAME
      ) : reader ? (
        <PlayerName region={reader.region} player={reader.player} />
      ) : (
        t("you")
      )}
    </div>
  );
}

export function ChatTurn({
  assistant,
  aside,
  children,
}: {
  assistant: boolean;
  /** Drawn at the right end of the sender's line, taking no height of its own
   * (a question's copy and edit buttons). */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="group/turn flex flex-col gap-2">
      <div className="flex h-7 items-center justify-between gap-2">
        <Sender assistant={assistant} />
        {aside}
      </div>
      <div className="flex flex-col gap-3 pl-7">{children}</div>
    </div>
  );
}

/** The question an answer put back to the reader, if it ended on one. */
export function askedQuestionOf(message: ChatUIMessage): ChatQuestion | null {
  for (const part of message.parts) {
    if (!isToolUIPart(part) || getToolName(part) !== CHAT_ASK_TOOL) continue;
    const question = parseChatQuestion(part.input);
    if (question) return question;
  }
  return null;
}

/** The products an answer offered, each once, in the order offered. */
export function offersOf(message: ChatUIMessage): ChatOfferCall[] {
  const offers = new Map<ChatOffer, ChatOfferCall>();
  for (const part of message.parts) {
    if (!isToolUIPart(part) || getToolName(part) !== CHAT_OFFER_TOOL) continue;
    const offer = parseChatOffer(part.input);
    if (offer && !offers.has(offer.product)) offers.set(offer.product, offer);
  }
  return [...offers.values()];
}

/** A question's text. */
export function questionOf(message: ChatUIMessage): string {
  return message.parts.map((p) => (p.type === "text" ? p.text : "")).join("\n");
}

export function ChatMessage({
  message,
  live = false,
  actions,
  editor,
  extra,
  answered,
  onAnswer,
}: {
  message: ChatUIMessage;
  /** This is the answer being written right now. */
  live?: boolean;
  /** The row of actions under the message (copy, edit, another answer). */
  actions?: ReactNode;
  /** A question being edited: drawn in place of its text. */
  editor?: ReactNode;
  /** Drawn under an answer's text, above its actions (an offer the page
   * makes, like asking a model with the web). */
  extra?: ReactNode;
  /** The reader's reply to the question this answer put to them, if any. */
  answered?: string;
  /** Sends a reply to that question; absent when it cannot be answered. */
  onAnswer?: (text: string) => void;
}) {
  if (message.role === "user") {
    return (
      <ChatTurn assistant={false} aside={editor ? undefined : actions}>
        {editor ?? <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{questionOf(message)}</p>}
      </ChatTurn>
    );
  }
  // The sources lead the answer whatever step read them: a reader checks
  // where a figure came from before reading what it says.
  const calls = message.parts.filter(isToolUIPart);
  // A question put back to the reader is drawn as one, and loading tools
  // reads nothing: neither is a source.
  const tools = calls.filter((p) => !CHAT_SILENT_TOOLS.includes(getToolName(p)));
  const asked = askedQuestionOf(message);
  const offers = offersOf(message);
  const body = splitChatSuggestions(chatAnswerText(message.parts)).body;
  // While this answer is being written, something always moves: a source
  // still being read spins on its own receipt; once they are all read and
  // before the first word, the model is thinking and says so; and while it
  // writes, a cursor sits at the end of the text, so a pause mid-sentence does
  // not read as an answer that stopped.
  const reading = calls.some((p) => p.state === "input-streaming" || p.state === "input-available");
  return (
    <ChatTurn assistant>
      <ChatSources
        parts={tools}
        cited={message.parts.filter((p): p is SourceUrlUIPart => p.type === "source-url")}
        live={live}
      />
      {body && <ChatMarkdown text={body} live={live} />}
      {live && !reading && !body && !asked && <ThinkingLine />}
      {asked && <ChatQuestionCard question={asked} answered={answered} onAnswer={live ? undefined : onAnswer} />}
      {!live && !body && !asked && <NoAnswerLine />}
      {!live && offers.map((offer) => <ChatOfferCard key={offer.product} offer={offer} />)}
      {!live && extra}
      {!live && actions}
    </ChatTurn>
  );
}

function ThinkingLine() {
  const { t } = useTranslation("components/chat/message");
  return (
    <span className="flex items-center gap-2 text-sm text-fd-muted-foreground">
      <Spinner className="size-3.5" />
      {t("thinking")}
    </span>
  );
}

/**
 * An answer that ended without a word, said rather than left blank: one died
 * on 2026-12-23 while the site was stalling, its tool calls timed out, and the
 * reader was left with a list of failed sources and nothing under it.
 */
function NoAnswerLine() {
  const { t } = useTranslation("components/chat/message");
  return <p className="text-sm text-fd-muted-foreground">{t("no-answer")}</p>;
}

/** The answer being written, before its first word arrives. */
export function ChatThinking() {
  return (
    <ChatTurn assistant>
      <ThinkingLine />
    </ChatTurn>
  );
}
