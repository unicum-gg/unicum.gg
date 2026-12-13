"use client";

import { SignInIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { LoginModal } from "@/components/login-modal";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { type ChatLinkQuestion, rememberChatQuestion } from "@/lib/chat-link";
import { useTranslation } from "@/hooks/use-translation";
import { ChatComposer, FREE_CHOICE } from "./composer";
import { useChatExamples } from "./examples";
import { forgetChatChoice } from "./pending";
import { ChatMessage, ChatTurn } from "./message";
import { ChatDisclaimer, ChatShell, ChatStage, ChatSuggestions } from "./shell";

/**
 * The chat for a reader who is not signed in: everything works up to sending,
 * which shows their question and asks them to sign in to get the answer.
 */
export function GuestChat({
  waiting,
  signedOut,
  link,
}: {
  /** The session is still being read: draw everything, send nothing yet, or a
   * signed-in reader would be asked to sign in. */
  waiting?: boolean;
  /** The session says signed out: the signed-in layout is no longer the one to
   * draw while the next visit loads. */
  signedOut?: boolean;
  /** The question the address carried: shown as asked when it was followed
   * from a page of this site, put in the input otherwise. */
  link?: ChatLinkQuestion | null;
} = {}) {
  useEffect(() => {
    if (signedOut) forgetChatChoice();
  }, [signedOut]);
  const { t } = useTranslation("components/chat/chat-view");
  const examples = useChatExamples();
  const [question, setQuestion] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [draft, setDraft] = useState("");
  // Applied when it arrives rather than as the initial state: the welcome is
  // already on screen while the session is read, and it is kept, not remounted.
  const [seenLink, setSeenLink] = useState<ChatLinkQuestion | null | undefined>(null);
  if (link !== seenLink) {
    setSeenLink(link);
    if (link?.send) setQuestion(link.question);
    else if (link) setDraft(link.question);
  }

  const ask = (text: string) => {
    rememberChatQuestion(text);
    setQuestion(text);
    setLoginOpen(true);
  };

  return (
    <ChatShell>
      <ChatStage
        empty={question === null}
        thread={
          question !== null && (
            <>
              <ChatMessage
                message={{ id: "guest", role: "user", parts: [{ type: "text", text: question }] }}
              />
              <ChatTurn assistant>
                <div className="flex flex-col items-start gap-3 rounded-lg border border-fd-border p-4">
                  <p className="text-[15px] font-medium">{t("guest-sign-in-title")}</p>
                  <p className="text-sm text-fd-muted-foreground">{t("guest-sign-in-body")}</p>
                  <Button onClick={() => setLoginOpen(true)}>
                    <SignInIcon />
                    {t("sign-in")}
                  </Button>
                </div>
              </ChatTurn>
            </>
          )
        }
        composer={
          <ChatComposer
            choice={FREE_CHOICE}
            onChoice={() => undefined}
            freeAvailable
            paidAvailable={false}
            busy={false}
            disabled={false}
            pending={Boolean(waiting)}
            large={question === null}
            value={draft}
            onValueChange={setDraft}
            onSend={ask}
            onStop={() => undefined}
          />
        }
        suggestions={
          question === null && (
            <ChatSuggestions examples={examples} onPick={ask} disabled={waiting} />
          )
        }
        below={<ChatDisclaimer />}
      />
      <Dialog open={loginOpen} onOpenChange={setLoginOpen}>
        {/* Mounted from the first send and kept, so closing it animates. */}
        {question !== null && <LoginModal />}
      </Dialog>
    </ChatShell>
  );
}
