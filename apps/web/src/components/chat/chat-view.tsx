"use client";

import { useHydrated } from "@/hooks/use-hydrated";
import { useTranslation } from "@/hooks/use-translation";
import { useSession } from "@/lib/auth-client";
import { GuestChat } from "./guest-chat";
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

  // Until the session is known, the welcome is drawn as it will look either
  // way, rather than a placeholder: it is the same screen for both, and the
  // first thing on it is the place to type. Sending waits for the answer.
  if (!hydrated || isPending) return <GuestChat waiting />;
  return session?.user ? <SignedInChat locale={locale} /> : <GuestChat />;
}
