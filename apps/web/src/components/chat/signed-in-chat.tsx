"use client";

import { WarningIcon } from "@phosphor-icons/react";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import useSWR from "swr";
import { ChatModelChoice } from "@unicum.gg/shared";
import { Button } from "@/components/ui/button";
import ROUTES from "@/constants/routes";
import STORAGE from "@/constants/storage";
import {
  CHAT_CONVERSATIONS_KEY,
  deleteChatConversation,
  useChatConversations,
  useChatUsage,
} from "@/hooks/use-chat";
import { useRegion } from "@/hooks/use-region";
import { useTranslation } from "@/hooks/use-translation";
import { splitLocale } from "@/lib/translations";
import type { ChatUIMessage } from "@/services/chat/answer";
import { ChatComposer, FREE_CHOICE, FreeLock, type ChatChoice } from "./composer";
import { ChatConversation } from "./conversation";
import { ChatConversationList } from "./conversation-list";
import { ChatDisclaimer, ChatShell } from "./shell";
import { ChatConversationSkeleton } from "./skeleton";
import { ChatUsageBar } from "./usage-bar";

function newConversationId(): string {
  return crypto.randomUUID();
}

/**
 * Which conversation the address names, `/chat/<id>`, read from the address
 * bar itself. Next's `usePathname` cannot say: `/chat/<id>` is served by the
 * static `/chat` page (see `proxy.ts`), and the router starts out on the
 * address that page was prerendered at, so it reads `/chat` on every one.
 * The page moves between conversations through the history API and announces
 * it with `NAVIGATE_EVENT`; the back button arrives as `popstate`.
 */
const NAVIGATE_EVENT = "unicum:chat-navigate";

function conversationOf(pathname: string): string | null {
  const prefix = `${ROUTES.CHAT}/`;
  const rest = splitLocale(pathname).rest;
  return rest.startsWith(prefix) ? decodeURIComponent(rest.slice(prefix.length)) || null : null;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("popstate", onChange);
  window.addEventListener(NAVIGATE_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(NAVIGATE_EVENT, onChange);
  };
}

function useConversationId(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => conversationOf(window.location.pathname),
    () => null,
  );
}

/** Point the address bar at a conversation (or at a new one, `null`), in the
 * reader's language, without a navigation: `replace` for the draft getting its
 * address, a new history entry for a conversation the reader opened. */
function showConversation(id: string | null, mode: "push" | "replace" = "replace") {
  const base = window.location.pathname.replace(/\/chat(?:\/[^/]*)?$/, "/chat");
  const url = id ? `${base}/${encodeURIComponent(id)}` : base;
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}

const PENDING_KEY = STORAGE.LOCAL_STORAGE.CHAT_PENDING_QUESTION;

/** The question typed before signing in. Read without clearing it (React may
 * run a state initializer twice); it is cleared once it is actually sent, so a
 * reload does not ask it twice. */
function readPendingQuestion(): string | null {
  try {
    return sessionStorage.getItem(PENDING_KEY)?.trim() || null;
  } catch {
    return null;
  }
}

function clearPendingQuestion() {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Nothing stored, or storage blocked.
  }
}

export function SignedInChat({ locale }: { locale: string }) {
  const { t } = useTranslation("components/chat/chat-view");
  const requested = useConversationId();
  const { region } = useRegion();
  const usage = useChatUsage(true);
  const list = useChatConversations(true);
  const [pending] = useState(readPendingQuestion);

  // A fresh id for a new conversation, replaced whenever the reader starts
  // another one. The URL only names it once its first question is sent.
  const [draftId, setDraftId] = useState(newConversationId);
  const activeId = requested ?? draftId;
  // The draft is the conversation being written in this tab: once its first
  // question names it in the URL it is still live here, and reading it back
  // from the database would remount it mid-answer (or 404 before it is saved).
  const stored = useSWR<{ conversation: { messages: ChatUIMessage[] } }>(
    requested && requested !== draftId ? `${CHAT_CONVERSATIONS_KEY}/${requested}` : null,
    { revalidateOnFocus: false },
  );

  // Until the reader picks, paid credit decides the default model.
  const [picked, setChoice] = useState<ChatChoice | null>(null);
  const free = usage.data?.free;
  const freeLock = !free?.available
    ? FreeLock.Paused
    : free.usedMonth >= free.limitMonth
      ? FreeLock.Month
      : free.usedDay >= free.limitDay
        ? FreeLock.Day
        : null;
  const freeAvailable = freeLock === null;
  const paidAvailable = (usage.data?.paid.available ?? false) && (usage.data?.paid.tokens ?? 0) > 0;
  // What the reader picked, or by default the paid model when there is credit.
  // A pick that cannot be served falls over to the other side while that one
  // can, and comes back by itself once it can be served again: a spent free
  // day moves a supporter onto Gunner, spent credit moves them onto Scout.
  const wanted: ChatChoice = picked ?? (paidAvailable ? ChatModelChoice.Standard : FREE_CHOICE);
  const choice: ChatChoice =
    wanted === FREE_CHOICE
      ? !freeAvailable && paidAvailable
        ? ChatModelChoice.Standard
        : FREE_CHOICE
      : !paidAvailable && freeAvailable
        ? FREE_CHOICE
        : wanted;

  const refresh = useCallback(() => {
    void usage.mutate();
    void list.mutate();
  }, [usage, list]);

  const startNew = () => {
    setDraftId(newConversationId());
    showConversation(null, "push");
  };

  const remove = async (id: string) => {
    if (!window.confirm(t("delete-confirm"))) return;
    if (await deleteChatConversation(id)) {
      if (id === activeId) startNew();
      void list.mutate();
    }
  };

  const loading = requested !== null && requested !== draftId && !stored.data && !stored.error;

  // Remembered for the next visit: see `ChatPending`.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE.LOCAL_STORAGE.CHAT_SIGNED_IN, choice);
    } catch {
      // Storage blocked: the next visit shows the signed-out layout a moment.
    }
  }, [choice]);

  const below = (
    <>
      {choice === FREE_CHOICE && usage.data?.free.logsPrompts && (
        <p className="flex items-center gap-2 rounded-lg bg-amber-500/10 px-3 py-1.5 text-xs">
          <WarningIcon className="size-4 shrink-0 text-amber-500" />
          {t("free-logged")}
        </p>
      )}
      <ChatUsageBar usage={usage.data} choice={choice} />
      <ChatDisclaimer />
    </>
  );
  // The question kept across sign-in waits for the quota to be known, so it is
  // sent with the right model rather than the default before usage loads.
  const autoSend = !requested && usage.data ? pending : null;

  return (
    <ChatShell
      aside={
        <ChatConversationList
          conversations={list.data?.conversations}
          activeId={requested}
          onNew={startNew}
          onOpen={(id) => showConversation(id, "push")}
          onDelete={remove}
        />
      }
    >
      {stored.error ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center text-sm text-fd-muted-foreground">
          {t("not-found")}
          <Button variant="outline" onClick={startNew}>
            {t("start-new")}
          </Button>
        </div>
      ) : loading || (pending && !usage.data) ? (
        <ChatConversationSkeleton
          composer={
            <ChatComposer
              pending
              choice={choice}
              onChoice={setChoice}
              freeAvailable={freeAvailable}
              freeLock={freeLock ?? undefined}
              paidAvailable={paidAvailable}
              busy={false}
              disabled={false}
              value=""
              onValueChange={() => undefined}
              onSend={() => undefined}
              onStop={() => undefined}
            />
          }
          below={below}
        />
      ) : (
        <ChatConversation
          key={activeId}
          id={activeId}
          initialMessages={stored.data?.conversation.messages ?? []}
          choice={choice}
          onChoice={setChoice}
          freeAvailable={freeAvailable}
          freeLock={freeLock ?? undefined}
          paidAvailable={paidAvailable}
          region={region}
          locale={locale}
          onFirstMessage={(question) => {
            clearPendingQuestion();
            if (!requested) showConversation(activeId);
            // In the list at once, titled as the server will title it, rather
            // than when the answer ends and the list is read again.
            const now = new Date().toISOString();
            void list.mutate(
              (prev) => ({
                conversations: [
                  { id: activeId, title: question.slice(0, 80), region, createdAt: now, updatedAt: now },
                  ...(prev?.conversations ?? []).filter((c) => c.id !== activeId),
                ],
              }),
              { revalidate: false },
            );
          }}
          onSettled={refresh}
          autoSend={autoSend}
          below={below}
        />
      )}
    </ChatShell>
  );
}
