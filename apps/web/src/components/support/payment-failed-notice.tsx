"use client";

import { WarningCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useTranslation } from "@/hooks/use-translation";

/**
 * Shown to a supporter whose last renewal was declined while Stripe retries
 * it. Their perks stay on meanwhile (`SUPPORTER_STATUSES`), so this is the one
 * place that says something is wrong, with the billing portal one click away:
 * it is where a card is replaced, and the commonest cause is one that expired.
 */
export function PaymentFailedNotice({
  busy,
  onUpdate,
}: {
  busy: boolean;
  onUpdate: () => void;
}) {
  const { t } = useTranslation("components/support/payment-failed-notice");
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-red-500/40 bg-red-500/5 p-3">
      <div className="flex gap-2">
        <WarningCircleIcon
          className="mt-0.5 size-4 shrink-0 text-red-500"
          weight="fill"
          aria-hidden
        />
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold">{t("title")}</span>
          <span className="text-xs text-fd-muted-foreground">{t("hint")}</span>
        </div>
      </div>
      <Button size="sm" onClick={onUpdate} disabled={busy}>
        {busy ? <Spinner /> : t("update-card")}
      </Button>
    </div>
  );
}
