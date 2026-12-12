"use client";

import { useHydrated } from "@/hooks/use-hydrated";
import { useTranslation } from "@/hooks/use-translation";
import { useSession } from "@/lib/auth-client";
import { GuestChat } from "./guest-chat";
import { ChatPending, rememberedChatChoice } from "./pending";
import { SignedInChat } from "./signed-in-chat";

/**
 * The chat, signed in or not. A signed-out reader gets the same page, examples
 * and input included, and is asked to sign in only when they send: the ask
 * comes with something they want answered, rather than standing between them
 * and a page they have not seen yet.
 */
export function ChatView() {
  const { locale } = useTranslation("components/chat/chat-view");
  const hydrated = useHydrated();
  const { data: session, isPending } = useSession();

  // Until the session is known: the signed-in frame for a reader this browser
  // has seen signed in, so it does not jump; otherwise the welcome as a guest
  // sees it, the first thing on it being the place to type. Sending waits.
  if (!hydrated || isPending) {
    const remembered = hydrated ? rememberedChatChoice() : null;
    return remembered !== null ? (
      <ChatPending
        choice={remembered}
        conversation={/\/chat\/[^/]+$/.test(window.location.pathname)}
      />
    ) : (
      <GuestChat waiting />
    );
  }
  return session?.user ? <SignedInChat locale={locale} /> : <GuestChat signedOut />;
}
