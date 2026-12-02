"use client";

import { ChatCircleTextIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/hooks/use-translation";
import { DiscordNudge, NudgeSubject } from "@/components/discord/nudge";
import { cn } from "@/lib/utils";
import UMAMI from "@/constants/umami";
import {
  FeedbackTopic,
  MESSAGE_MAX_LENGTH,
  SENTIMENT_EMOJI,
  SENTIMENT_ORDER,
  type FeedbackBody,
  type FeedbackSentiment,
} from "./schema";
import { Hint } from "@/components/hint";

const TOPICS = Object.values(FeedbackTopic);

/**
 * Top-bar feedback affordance: a small "Feedback" trigger (a speech bubble on a
 * phone, where the strip has no room for the word) that opens a popover with a
 * topic selector, a free-text field and an optional sentiment emoji row.
 * On submit it POSTs to `/api/feedback`, which forwards it to our private
 * Discord channel (attaching the sender's WG identity server-side when signed
 * in). Rendered only when the feature is configured (see the top-bar).
 */
export function FeedbackWidget() {
  const { t } = useTranslation("components/feedback/feedback-widget");
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState<FeedbackTopic | "">("");
  const [sentiment, setSentiment] = useState<FeedbackSentiment | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  /** Keeps the panel open on a thank-you after a send. A toast lasts a few
   * seconds, which is long enough to acknowledge the message and not long
   * enough to read an invitation and act on it. */
  const [sent, setSent] = useState(false);

  const canSend = !!topic && message.trim().length > 0 && !busy;

  /**
   * Blank slate for the next message.
   *
   * Run on OPEN rather than on close, like the video dialogue: closing happens
   * through several paths and only some of them go through `onOpenChange`, so
   * resetting there would leave the thank-you up and the panel offering nothing
   * to type into the next time it is opened.
   */
  function reset() {
    setTopic("");
    setSentiment(null);
    setMessage("");
    setSent(false);
  }

  async function submit() {
    if (!topic || !message.trim()) return;
    setBusy(true);
    try {
      const body: FeedbackBody = {
        topic,
        sentiment: sentiment ?? undefined,
        message: message.trim(),
        page: window.location.pathname + window.location.search,
        umamiSessionId: (window as unknown as Record<string, string | undefined>)[
          UMAMI.SESSION_GLOBAL
        ],
      };
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(String(res.status));
      // The panel stays open on its own confirmation instead: the form is gone,
      // so there is room to say thank you and to point at where the people who
      // read this are.
      setTopic("");
      setSentiment(null);
      setMessage("");
      setSent(true);
    } catch {
      toast.error(t("failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) return;
        reset();
        // Opening this panel is a gesture the automation fleet never makes, so
        // it counts a reader `components/script/pageview-gate` has not seen
        // turn a page yet. On open rather than on submit: releasing the held
        // pageview is what mints the session id, and the body below carries
        // it, so the round trip has to have landed before the form is sent.
        (window as unknown as Record<string, (() => void) | undefined>)[
          UMAMI.QUALIFY_GLOBAL
        ]?.();
      }}
    >
      {/* The hint wraps the trigger rather than sitting inside it: an
          `asChild` trigger hands its props to its single child, and a wrapper
          that does not forward them would leave the popover unable to open. */}
      <Hint content={t("trigger")}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={t("trigger")}
            className="shrink-0 cursor-pointer font-medium text-fd-muted-foreground transition-colors hover:text-fd-foreground"
          >
            {/* A speech bubble on a phone: the word is the widest thing on the
                strip in several languages, and this one is understood without
                it. The label stays the accessible name. */}
            <span className="hidden sm:inline">{t("trigger")}</span>
            <ChatCircleTextIcon className="size-4 sm:hidden" aria-hidden />
          </button>
        </PopoverTrigger>
      </Hint>
      <PopoverContent align="end" className="w-80 p-3">
        {sent ? (
          <div className="flex flex-col gap-2.5">
            <div className="text-sm font-medium text-fd-foreground">
              {t("sent")}
            </div>
            <DiscordNudge subject={NudgeSubject.Feedback} />
            <Button size="sm" variant="ghost" onClick={() => setSent(false)}>
              {t("send-another")}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <div className="text-sm font-medium text-fd-foreground">
              {t("title")}
            </div>
            <Select
              value={topic}
              onValueChange={(v) => setTopic(v as FeedbackTopic)}
            >
              <SelectTrigger className="w-full" size="sm">
                <SelectValue placeholder={t("topic-placeholder")} />
              </SelectTrigger>
              <SelectContent>
                {TOPICS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {t(`topics.${option}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={MESSAGE_MAX_LENGTH}
              placeholder={t("message-placeholder")}
              className="min-h-24 resize-none text-sm"
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                {SENTIMENT_ORDER.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-label={t(`sentiments.${s}`)}
                    aria-pressed={sentiment === s}
                    onClick={() => setSentiment((cur) => (cur === s ? null : s))}
                    className={cn(
                      "flex size-8 cursor-pointer items-center justify-center rounded-md text-lg transition-all hover:bg-fd-accent",
                      sentiment === s
                        ? "bg-fd-accent ring-2 ring-brand"
                        : "opacity-60 hover:opacity-100",
                  )}
                >
                  {SENTIMENT_EMOJI[s]}
                </button>
                ))}
              </div>
              <Button size="sm" onClick={submit} disabled={!canSend}>
                {busy ? <Spinner className="size-4" /> : t("send")}
              </Button>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
