"use client";

import {
  ArrowClockwiseIcon,
  CheckIcon,
  CopyIcon,
  PencilSimpleIcon,
  SpeakerHighIcon,
  StopIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
} from "@phosphor-icons/react";
import { ChatFeedback } from "@unicum.gg/shared";
import { cn } from "@/lib/utils";
import { type KeyboardEvent, type ReactNode, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useTranslation } from "@/hooks/use-translation";

/** One small icon action under a message, named on hover. */
function Action({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          className="flex size-7 items-center justify-center rounded-md text-fd-muted-foreground transition-colors hover:bg-fd-muted/60 hover:text-fd-foreground"
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

/** Copy the text, and say so for a moment. */
function CopyAction({ text }: { text: string }) {
  const { t } = useTranslation("components/chat/message");
  const [copied, setCopied] = useState(false);
  return (
    <Action
      label={copied ? t("copied") : t("copy")}
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      {copied ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
    </Action>
  );
}

/**
 * An answer as speech would say it: the words, without the markdown around
 * them. Tables and diagrams are left out rather than read cell by cell, a link
 * is read as its text, and list markers and emphasis go.
 */
function speakable(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .split("\n")
    .filter((line) => !/^\s*\|/.test(line))
    .join("\n")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|[-*+]|\d+[.)])\s+/gm, "")
    .replace(/[*_`~>]/g, "")
    .replace(/\n{2,}/g, ". ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The voice to read with: one for the page's language when the system has
 * one, so a French answer is not read with an English accent. */
function voiceFor(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const base = lang.toLowerCase().split("-")[0];
  return (
    voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(base))
  );
}

/**
 * Read the answer aloud with the browser's own speech, and stop it. Free, no
 * request leaves the page, and only one answer speaks at a time.
 */
function SpeakAction({ text }: { text: string }) {
  const { t } = useTranslation("components/chat/message");
  const [speaking, setSpeaking] = useState(false);
  // Leaving the conversation stops the voice with it.
  useEffect(
    () => () => {
      if (speaking) window.speechSynthesis.cancel();
    },
    [speaking],
  );
  if (typeof window !== "undefined" && !("speechSynthesis" in window)) return null;
  const toggle = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(speakable(text));
    const lang = document.documentElement.lang || "en";
    utterance.lang = lang;
    const voice = voiceFor(lang);
    if (voice) utterance.voice = voice;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utterance);
  };
  return (
    <Action label={speaking ? t("stop-reading") : t("read-aloud")} onClick={toggle}>
      {speaking ? <StopIcon weight="fill" className="size-3.5" /> : <SpeakerHighIcon className="size-4" />}
    </Action>
  );
}

/** Under a question: edit it, or copy it. Shown on hover, like a chat's. */
export function QuestionActions({ text, onEdit }: { text: string; onEdit?: () => void }) {
  const { t } = useTranslation("components/chat/message");
  return (
    <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover/turn:opacity-100 focus-within:opacity-100">
      <CopyAction text={text} />
      {onEdit && (
        <Action label={t("edit")} onClick={onEdit}>
          <PencilSimpleIcon className="size-4" />
        </Action>
      )}
    </div>
  );
}

/**
 * Good answer, bad answer: the reader's verdict, recorded and shown as a
 * reaction on the answer in the private Discord log, which is what the
 * assistant is improved from. Pressing the chosen one again withdraws it.
 */
function FeedbackActions({
  initial,
  onFeedback,
}: {
  initial: ChatFeedback | null;
  onFeedback: (feedback: ChatFeedback | null) => Promise<boolean>;
}) {
  const { t } = useTranslation("components/chat/message");
  const [value, setValue] = useState<ChatFeedback | null>(initial);
  const press = async (pressed: ChatFeedback) => {
    const next = value === pressed ? null : pressed;
    const previous = value;
    setValue(next);
    if (!(await onFeedback(next))) setValue(previous);
  };
  return (
    <>
      <Action label={t("good-answer")} onClick={() => void press(ChatFeedback.Up)}>
        <ThumbsUpIcon weight={value === ChatFeedback.Up ? "fill" : "regular"} className={cn("size-4", value === ChatFeedback.Up && "text-brand")} />
      </Action>
      <Action label={t("bad-answer")} onClick={() => void press(ChatFeedback.Down)}>
        <ThumbsDownIcon weight={value === ChatFeedback.Down ? "fill" : "regular"} className={cn("size-4", value === ChatFeedback.Down && "text-brand")} />
      </Action>
    </>
  );
}

/** Under an answer: copy it, read it, judge it, and on the last one, ask for
 * another. */
export function AnswerActions({
  text,
  onRegenerate,
  feedback,
  onFeedback,
}: {
  text: string;
  onRegenerate?: () => void;
  /** The verdict already given, and how to record a new one; absent on an
   * answer that cannot be judged (still being written, not yet saved). */
  feedback?: ChatFeedback | null;
  onFeedback?: (feedback: ChatFeedback | null) => Promise<boolean>;
}) {
  const { t } = useTranslation("components/chat/message");
  return (
    <div className="-ml-1.5 flex items-center gap-0.5">
      {text && <CopyAction text={text} />}
      {text && <SpeakAction text={text} />}
      {onFeedback && <FeedbackActions initial={feedback ?? null} onFeedback={onFeedback} />}
      {onRegenerate && (
        <Action label={t("regenerate")} onClick={onRegenerate}>
          <ArrowClockwiseIcon className="size-4" />
        </Action>
      )}
    </div>
  );
}

/**
 * A question being edited, in place of it: sending it drops everything that
 * followed and asks again from there, which the hint says before it happens.
 */
export function QuestionEditor({
  initial,
  onCancel,
  onSubmit,
}: {
  initial: string;
  onCancel: () => void;
  onSubmit: (text: string) => void;
}) {
  const { t } = useTranslation("components/chat/message");
  const [value, setValue] = useState(initial);
  const trimmed = value.trim();
  const submit = () => trimmed && onSubmit(trimmed);
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
    if (e.key === "Escape") onCancel();
  };
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-fd-border bg-fd-card p-2 focus-within:border-brand/60">
      <textarea
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        rows={2}
        className="w-full resize-none bg-transparent px-2 py-1 text-[15px] leading-relaxed outline-none field-sizing-content"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="px-2 text-xs text-fd-muted-foreground">{t("edit-hint")}</span>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={onCancel}>
            {t("cancel")}
          </Button>
          <Button size="sm" onClick={submit} disabled={!trimmed}>
            {t("send")}
          </Button>
        </div>
      </div>
    </div>
  );
}
