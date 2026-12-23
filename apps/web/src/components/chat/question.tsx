"use client";

import { CheckIcon, PaperPlaneRightIcon, QuestionIcon } from "@phosphor-icons/react";
import { type ChatQuestion, chatQuestionReply } from "@unicum.gg/shared";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

/**
 * A question an answer put back to the reader, with its options. One pick
 * sends at once; a question taking several is sent with its button. The pick
 * goes out as the reader's next message, so typing something else in the
 * composer answers it just as well. Once answered (or while another answer is
 * being written) the options stay on screen, the ones picked marked, and
 * nothing can be sent from them again.
 */
export function ChatQuestionCard({
  question,
  answered,
  onAnswer,
}: {
  question: ChatQuestion;
  /** The reader's reply, once there is one. */
  answered?: string;
  /** Absent when the question can no longer be answered from here. */
  onAnswer?: (text: string) => void;
}) {
  const { t } = useTranslation("components/chat/question");
  const [picked, setPicked] = useState<string[]>([]);
  const open = !!onAnswer && answered === undefined;
  // A reply is the picks joined (`chatQuestionReply`), so it is split back the
  // same way; anything the reader typed instead marks nothing.
  const replied = answered === undefined ? null : new Set([answered, ...answered.split(", ")]);
  const isPicked = (option: string) => (replied ? replied.has(option) : picked.includes(option));
  const choose = (option: string) => {
    if (!open) return;
    if (!question.multiple) {
      onAnswer?.(chatQuestionReply([option]));
      return;
    }
    setPicked((all) => (all.includes(option) ? all.filter((o) => o !== option) : [...all, option]));
  };
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-fd-border p-3">
      <p className="flex items-start gap-2 text-[15px] font-medium leading-relaxed">
        <QuestionIcon className="mt-1 size-4 shrink-0 text-brand" />
        {question.question}
      </p>
      <div className="flex flex-col gap-2">
        {question.options.map((option) => {
          const on = isPicked(option);
          return (
            <button
              key={option}
              type="button"
              disabled={!open}
              aria-pressed={question.multiple ? on : undefined}
              onClick={() => choose(option)}
              className={cn(
                "flex w-full items-start gap-2 rounded-md border px-3 py-2 text-left text-sm leading-snug transition-colors",
                on
                  ? "border-brand bg-brand/10 text-fd-foreground"
                  : "border-fd-border bg-background text-fd-muted-foreground",
                open && !on && "hover:bg-fd-muted hover:text-fd-foreground",
                !open && !on && "opacity-50",
              )}
            >
              {question.multiple && (
                <span
                  className={cn(
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm border",
                    on ? "border-brand bg-brand text-white" : "border-fd-border",
                  )}
                >
                  {on && <CheckIcon className="size-3" weight="bold" />}
                </span>
              )}
              <span className="min-w-0 flex-1">{option}</span>
            </button>
          );
        })}
      </div>
      {open && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-fd-muted-foreground">
            {t(question.multiple ? "hint-multiple" : "hint-single")}
          </p>
          {question.multiple && (
            <Button
              size="sm"
              disabled={picked.length === 0}
              onClick={() => onAnswer?.(chatQuestionReply(question.options.filter((o) => picked.includes(o))))}
            >
              <PaperPlaneRightIcon />
              {t("send")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
