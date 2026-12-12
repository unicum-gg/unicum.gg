"use client";

import { ArrowClockwiseIcon, CheckIcon, CopyIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { type KeyboardEvent, type ReactNode, useState } from "react";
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

/** Under a question: edit it, or copy it. Shown on hover, like a chat's. */
export function QuestionActions({ text, onEdit }: { text: string; onEdit?: () => void }) {
  const { t } = useTranslation("components/chat/message");
  return (
    <div className="-ml-1.5 flex items-center gap-0.5 opacity-0 transition-opacity group-hover/turn:opacity-100 focus-within:opacity-100">
      <CopyAction text={text} />
      {onEdit && (
        <Action label={t("edit")} onClick={onEdit}>
          <PencilSimpleIcon className="size-4" />
        </Action>
      )}
    </div>
  );
}

/** Under an answer: copy it, and on the last one, ask for another. */
export function AnswerActions({ text, onRegenerate }: { text: string; onRegenerate?: () => void }) {
  const { t } = useTranslation("components/chat/message");
  return (
    <div className="-ml-1.5 flex items-center gap-0.5">
      <CopyAction text={text} />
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
