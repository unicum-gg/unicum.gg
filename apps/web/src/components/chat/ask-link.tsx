"use client";

import type { ComponentProps } from "react";
import Link from "@/components/link";
import { trackEvent } from "@/lib/analytics";
import { ChatEntry, chatHref, rememberChatQuestion } from "@/lib/chat-link";

/** The event every way into the chat counts under, with its `source`. */
export const CHAT_ENTRY_EVENT = "chat-entry";

/** Count one way into the chat, and keep the question for the chat to send on
 * arrival when there is one. */
export function enterChat(question: string | undefined, source: ChatEntry): void {
  if (question) rememberChatQuestion(question);
  trackEvent(CHAT_ENTRY_EVENT, { source });
}

/**
 * A link into the chat that asks `question` there, counted under `source`.
 * With no question it opens the chat empty. A real link, so it can be opened in
 * a new tab, where it only fills the input: the question is sent on arrival
 * only when followed in this tab.
 */
export function AskAssistantLink({
  question,
  source,
  onClick,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & {
  question?: string;
  source: ChatEntry;
}) {
  return (
    <Link
      {...props}
      href={chatHref(question, source)}
      prefetch="intent"
      // The chat is not a page to index, least of all once per question.
      rel="nofollow"
      onClick={(e) => {
        enterChat(question, source);
        onClick?.(e);
      }}
    />
  );
}
