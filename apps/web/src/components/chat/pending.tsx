"use client";

import { isChatModelChoice } from "@unicum.gg/shared";
import STORAGE from "@/constants/storage";
import { ChatComposer, FREE_CHOICE, type ChatChoice } from "./composer";
import { ChatDisclaimer, ChatShell, ChatStage } from "./shell";
import { ChatConversationSkeleton } from "./skeleton";
import { ChatUsageBar } from "./usage-bar";

/**
 * The model a reader who used the chat signed in last had, or null when this
 * browser has not seen them signed in (or forgot it). Read once the page runs.
 */
export function rememberedChatChoice(): ChatChoice | null {
  try {
    const value = localStorage.getItem(STORAGE.LOCAL_STORAGE.CHAT_SIGNED_IN);
    if (value === null) return null;
    return isChatModelChoice(value) ? value : FREE_CHOICE;
  } catch {
    return null;
  }
}

/** Forget it, once the session says the reader is signed out. */
export function forgetChatChoice() {
  try {
    localStorage.removeItem(STORAGE.LOCAL_STORAGE.CHAT_SIGNED_IN);
  } catch {
    // Nothing stored, or storage blocked.
  }
}

/**
 * The signed-in page while the session is still being read, for a reader this
 * browser has seen signed in: the same frame, the input in place with their
 * last model, and the thread outlined when the address names a conversation.
 * Without it the signed-out page showed for a moment and then jumped.
 */
export function ChatPending({ choice, conversation }: { choice: ChatChoice; conversation: boolean }) {
  const paid = choice !== FREE_CHOICE;
  const composer = (
    <ChatComposer
      pending
      choice={choice}
      onChoice={() => undefined}
      freeAvailable={!paid}
      paidAvailable={paid}
      busy={false}
      disabled={false}
      large={!conversation}
      value=""
      onValueChange={() => undefined}
      onSend={() => undefined}
      onStop={() => undefined}
    />
  );
  const below = (
    <>
      <ChatUsageBar usage={undefined} choice={choice} />
      <ChatDisclaimer />
    </>
  );
  return (
    <ChatShell aside={<div />}>
      {conversation ? (
        <ChatConversationSkeleton composer={composer} below={below} />
      ) : (
        <ChatStage empty thread={null} composer={composer} below={below} />
      )}
    </ChatShell>
  );
}
