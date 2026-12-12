"use client";

import { ArrowUpIcon, GlobeIcon, StopIcon } from "@phosphor-icons/react";
import { type KeyboardEvent, type RefObject, useEffect, useRef } from "react";
import {
  CHAT_MAX_INPUT_CHARS,
  CHAT_MODEL_NAMES,
  CHAT_MODEL_SPECS,
  CHAT_SUPPORTER_MODELS,
  ChatModelChoice,
} from "@unicum.gg/shared";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SegmentedControl } from "@/components/segmented-control";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { ChatModelsInfo } from "./models-info";

/** What a question is sent to: the free models, or a supporter's choice. */
export const FREE_CHOICE = "free" as const;
export type ChatChoice = typeof FREE_CHOICE | ChatModelChoice;

/** Why the free model is unavailable. */
export enum FreeLock {
  Day = "day",
  Month = "month",
  Paused = "paused",
}

/** Spelled out so every key the control renders is greppable. */
const FREE_LOCK_KEY: Record<FreeLock, string> = {
  [FreeLock.Day]: "free-locked-day",
  [FreeLock.Month]: "free-locked-month",
  [FreeLock.Paused]: "free-locked",
};

/**
 * The input, as one frame: what the reader writes, and under it the model and
 * the send button. It lights up in the brand colour while it has focus, which
 * is the one accent the page spends.
 */
export function ChatComposer({
  choice,
  onChoice,
  freeAvailable,
  freeLock = FreeLock.Paused,
  paidAvailable,
  busy,
  disabled,
  large,
  value,
  onValueChange,
  inputRef,
  onSend,
  onStop,
  pending = false,
}: {
  choice: ChatChoice;
  onChoice: (choice: ChatChoice) => void;
  freeAvailable: boolean;
  /** Why the free model cannot be used, when it cannot: its day or its month
   * is spent, or no free model is free right now. */
  freeLock?: FreeLock;
  /** Whether the account has paid credit to draw from. */
  paidAvailable: boolean;
  busy: boolean;
  disabled: boolean;
  /** Taller, for the empty conversation where the input is the page. */
  large?: boolean;
  /** The draft, held by the conversation so a suggestion can fill it. */
  value: string;
  onValueChange: (value: string) => void;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  onSend: (text: string) => void;
  onStop: () => void;
  /** Drawn as it will be while what it needs is still loading: in place and
   * full strength, but nothing can be typed or sent yet. */
  pending?: boolean;
}) {
  const { t } = useTranslation("components/chat/composer");
  // The input takes the focus as the page opens, so a reader can type at once,
  // except on a touch screen, where focusing would throw the keyboard up over
  // the page before they asked for it.
  const own = useRef<HTMLTextAreaElement | null>(null);
  const ref = inputRef ?? own;
  useEffect(() => {
    if (disabled || pending || !window.matchMedia("(pointer: fine)").matches) return;
    ref.current?.focus({ preventScroll: true });
  }, [disabled, pending, ref]);
  const trimmed = value.trim();
  const canSend = !busy && !disabled && !pending && trimmed.length > 0 && trimmed.length <= CHAT_MAX_INPUT_CHARS;

  const send = () => {
    if (!canSend) return;
    onSend(trimmed);
    onValueChange("");
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  // Every model is shown, the ones this reader cannot use greyed out with a
  // word on how to get them, so the free tier sees what supporting adds.
  const segments = [
    {
      id: FREE_CHOICE as ChatChoice,
      label: CHAT_MODEL_NAMES.free,
      locked: !freeAvailable,
      tooltip: freeAvailable ? undefined : t(FREE_LOCK_KEY[freeLock]),
    },
    ...[ChatModelChoice.Standard, ChatModelChoice.Deep].map((id) => ({
      id: id as ChatChoice,
      label: CHAT_MODEL_NAMES[id],
      locked: !paidAvailable,
      tooltip: paidAvailable ? undefined : t("paid-locked"),
    })),
  ];
  const web = choice !== FREE_CHOICE && CHAT_MODEL_SPECS[CHAT_SUPPORTER_MODELS[choice]].web;

  return (
    <div className="rounded-lg border border-fd-border bg-fd-card transition-colors focus-within:border-brand/60">
      <textarea
        ref={ref}
        value={value}
        readOnly={pending}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={onKeyDown}
        rows={large ? 3 : 1}
        maxLength={CHAT_MAX_INPUT_CHARS}
        placeholder={t("placeholder")}
        aria-label={t("placeholder")}
        disabled={disabled}
        className={cn(
          "block max-h-60 w-full resize-none bg-transparent px-4 pt-3.5 text-[15px] leading-relaxed outline-none field-sizing-content placeholder:text-fd-muted-foreground disabled:opacity-50",
          large ? "min-h-24" : "min-h-12",
        )}
      />
      <div className="flex items-center justify-between gap-2 px-2 pb-2">
        <div className="flex items-center gap-1">
          <SegmentedControl compact segments={segments} active={choice} onSelect={onChoice} />
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                aria-disabled={!web || undefined}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium",
                  web ? "bg-brand/10 text-brand" : "cursor-not-allowed text-fd-muted-foreground opacity-45",
                )}
              >
                <GlobeIcon className="size-3.5" />
                {t("web")}
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">{web ? t("web-hint") : t("web-locked")}</TooltipContent>
          </Tooltip>
          <ChatModelsInfo />
        </div>
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label={t("stop")}
            className="flex size-8 items-center justify-center rounded-md bg-fd-muted text-fd-foreground transition-colors hover:bg-fd-border"
          >
            <StopIcon weight="fill" className="size-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={send}
            disabled={!canSend}
            aria-label={t("send")}
            className="flex size-8 items-center justify-center rounded-md bg-brand text-white transition-opacity disabled:opacity-30"
          >
            <ArrowUpIcon weight="bold" className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}
