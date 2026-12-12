"use client";

import { InfoIcon } from "@phosphor-icons/react";
import {
  CHAT_DONATION_CREDIT_DAYS,
  CHAT_MODEL_NAMES,
  CHAT_PACK_CREDIT_DAYS,
  CHAT_PACK_SHARE,
  CHAT_SUPPORT_SHARE,
  ChatModelChoice,
} from "@unicum.gg/shared";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { ChatUsage } from "@/hooks/use-chat";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";

/**
 * How usage works, beside the gauge that counts it: the free allowance, the
 * monthly one a pledge gives (renewed with each payment, nothing carried over),
 * a donation's month, and packs (drawn last, kept 90 days). The same rules as
 * the terms, said where a reader runs into them, with this reader's own dates.
 */
export function ChatUsageInfo({ usage }: { usage: ChatUsage }) {
  const { t } = useTranslation("components/chat/usage-info");
  const { num, date } = useFormat();
  const compact = num({ notation: "compact", maximumFractionDigits: 1 });
  const day = date("d MMMM");
  const free = CHAT_MODEL_NAMES.free;
  const paid = `${CHAT_MODEL_NAMES[ChatModelChoice.Standard]}, ${CHAT_MODEL_NAMES[ChatModelChoice.Deep]}`;
  const rows = [
    t("free", {
      model: free,
      limit: compact.format(usage.free.limitMonth),
      daily: compact.format(usage.free.limitDay),
      date: day.format(new Date(usage.free.resetsAt)),
    }),
    t("monthly", { share: CHAT_SUPPORT_SHARE * 100, models: paid }),
    t("donation", { days: CHAT_DONATION_CREDIT_DAYS }),
    t("pack", { share: CHAT_PACK_SHARE * 100, days: CHAT_PACK_CREDIT_DAYS }),
  ];
  const mine = [
    usage.paid.monthlyResetsAt &&
      t("mine-monthly", {
        tokens: compact.format(usage.paid.monthlyTokens),
        date: day.format(new Date(usage.paid.monthlyResetsAt)),
      }),
    usage.paid.packExpiresAt &&
      t("mine-pack", {
        tokens: compact.format(usage.paid.packTokens),
        date: day.format(new Date(usage.paid.packExpiresAt)),
      }),
  ].filter(Boolean);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={t("label")}
          className="flex size-6 items-center justify-center rounded-md transition-colors hover:bg-fd-muted/50 hover:text-fd-foreground"
        >
          <InfoIcon className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" align="start" className="flex-col items-start gap-2 py-2.5">
        <p className="font-semibold">{t("label")}</p>
        {rows.map((row) => (
          <p key={row} className="opacity-80">
            {row}
          </p>
        ))}
        {mine.length > 0 && (
          <div className="flex flex-col gap-1 border-t border-background/20 pt-2">
            {mine.map((line) => (
              <p key={line as string}>{line}</p>
            ))}
          </div>
        )}
      </TooltipContent>
    </Tooltip>
  );
}
