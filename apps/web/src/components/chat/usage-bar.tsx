"use client";

import { CoinsIcon, HeartIcon } from "@phosphor-icons/react";
import Link from "@/components/link";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import type { ChatUsage } from "@/hooks/use-chat";
import { useTranslation } from "@/hooks/use-translation";
import { ChatPackDialog } from "./pack-dialog";
import { ChatUsageInfo } from "./usage-info";
import { FREE_CHOICE, type ChatChoice } from "./composer";

/** A small ring filled to `ratio`: what is left, at a glance, in the space
 * of an icon. */
function Gauge({ ratio }: { ratio: number }) {
  const r = 6;
  const c = 2 * Math.PI * r;
  const filled = Math.min(1, Math.max(0, ratio));
  return (
    // From the top, counter-clockwise: what has been used opens on the right
    // and grows towards the left.
    <svg viewBox="0 0 16 16" className="size-4 shrink-0 -rotate-90 -scale-y-100" aria-hidden="true">
      <circle cx="8" cy="8" r={r} fill="none" strokeWidth="2.5" className="stroke-fd-border" />
      <circle
        cx="8"
        cy="8"
        r={r}
        fill="none"
        strokeWidth="2.5"
        strokeDasharray={`${filled * c} ${c}`}
        className="stroke-brand"
      />
    </svg>
  );
}

/**
 * What the reader has left to ask with, for the tier they picked, and the two
 * ways to get more: a one-off pack, or a bigger monthly pledge.
 */
export function ChatUsageBar({ usage, choice }: { usage: ChatUsage | undefined; choice: ChatChoice }) {
  const { t } = useTranslation("components/chat/usage-bar");
  const { num } = useFormat();
  if (!usage) return <div className="h-6" />;
  const compact = num({ notation: "compact", maximumFractionDigits: 1 });

  const free = choice === FREE_CHOICE;
  const left = Math.max(0, usage.free.limitMonth - usage.free.usedMonth);
  // The day's limit binds before the month's: once it is spent, that is what
  // the reader needs to read, or the month's figure promises answers that
  // will be refused.
  const dayLeft = Math.max(0, usage.free.limitDay - usage.free.usedDay);
  const daySpent = left > 0 && dayLeft === 0;

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-fd-muted-foreground">
      <div className="flex items-center gap-2">
        {free ? (
          <Gauge ratio={daySpent ? 0 : left / usage.free.limitMonth} />
        ) : (
          usage.paid.monthlyGrantedTokens > 0 && (
            <Gauge ratio={usage.paid.monthlyTokens / usage.paid.monthlyGrantedTokens} />
          )
        )}
        <span className="tabular-nums">
          {free && daySpent
            ? t("free-day-spent")
            : free
            ? t("free-left", {
                left: compact.format(left),
                limit: compact.format(usage.free.limitMonth),
              })
            : usage.paid.packTokens > 0
              ? t("paid-left-with-packs", {
                  left: compact.format(usage.paid.monthlyTokens),
                  packs: compact.format(usage.paid.packTokens),
                })
              : t("paid-left", { left: compact.format(usage.paid.monthlyTokens) })}
        </span>
        <ChatUsageInfo usage={usage} />
      </div>
      <div className="flex items-center gap-3">
        <ChatPackDialog>
          <button type="button" className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
            <CoinsIcon className="size-3.5" />
            {t("buy-usage")}
          </button>
        </ChatPackDialog>
        <Link href={ROUTES.SUPPORT} className="inline-flex items-center gap-1 font-medium hover:text-fd-foreground">
          <HeartIcon className="size-3.5" />
          {usage.paid.supporter ? t("raise-pledge") : t("become-supporter")}
        </Link>
      </div>
    </div>
  );
}
