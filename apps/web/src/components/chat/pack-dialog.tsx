"use client";

import { LockIcon } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import {
  CHAT_PACK_PRESETS_EUR,
  CHAT_MODEL_NAMES,
  CHAT_PACK_SHARE,
  chatTokensAtLeast,
  ChatModelChoice,
  chatModelCostFactor,
  SupportMode,
} from "@unicum.gg/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { track } from "@/services/analytics";
import { CHECKOUT_CURRENCY } from "@/services/analytics/checkout";
import { AnalyticsEvent } from "@/services/analytics/events";

/**
 * Buy chat usage once. A pack is a one-off support payment: it shows on the
 * supporters board like any other, and half of what it nets becomes chat
 * credit. The token count is computed at the fallback exchange rate, which
 * undervalues the euro, so the page promises "at least" and the credit lands
 * at or above it.
 */
export function ChatPackDialog({ children }: { children: ReactNode }) {
  const { t } = useTranslation("components/chat/pack-dialog");
  const { num } = useFormat();
  const [eur, setEur] = useState<number>(CHAT_PACK_PRESETS_EUR[1]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const tokens = (amount: number) => chatTokensAtLeast(amount * 100, CHAT_PACK_SHARE);

  const checkout = async () => {
    setBusy(true);
    setError(false);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amountCents: eur * 100, mode: SupportMode.ChatPack }),
      });
      const json = (await res.json()) as { url?: string };
      if (!res.ok || !json.url) throw new Error("checkout");
      track(AnalyticsEvent.BeginCheckout, {
        mode: SupportMode.ChatPack,
        value: eur,
        currency: CHECKOUT_CURRENCY,
      });
      window.location.href = json.url;
    } catch {
      setError(true);
      setBusy(false);
    }
  };

  return (
    <Dialog onOpenChange={(open) => open && track(AnalyticsEvent.ChatPackOpen, {})}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description", { share: CHAT_PACK_SHARE * 100 })}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          {CHAT_PACK_PRESETS_EUR.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setEur(preset)}
              className={cn(
                "flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors",
                eur === preset
                  ? "border-brand bg-brand/10"
                  : "border-fd-border hover:bg-fd-border/40",
              )}
            >
              <span className="text-sm font-semibold tabular-nums">€{preset}</span>
              <span className="text-xs text-fd-muted-foreground">
                {t("tokens-at-least", {
                  tokens: num({ notation: "compact", maximumFractionDigits: 1 }).format(tokens(preset)),
                })}
              </span>
            </button>
          ))}
        </div>
        <p className="text-xs text-fd-muted-foreground">{t("validity", {
            deep: CHAT_MODEL_NAMES[ChatModelChoice.Deep],
            standard: CHAT_MODEL_NAMES[ChatModelChoice.Standard],
            factor: chatModelCostFactor(ChatModelChoice.Deep),
          })}</p>
        <Button className="w-full" onClick={checkout} disabled={busy}>
          {busy ? <Spinner /> : t("buy", { amount: `€${eur}` })}
        </Button>
        {error && <p className="text-center text-xs text-red-500">{t("error")}</p>}
        <div className="flex items-center justify-center gap-1.5 text-xs text-fd-muted-foreground">
          <LockIcon className="size-3.5" />
          {t("secured")}
        </div>
      </DialogContent>
    </Dialog>
  );
}
