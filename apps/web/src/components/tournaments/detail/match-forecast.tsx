"use client";

import { ChartBarHorizontalIcon } from "@phosphor-icons/react/dist/ssr";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

const PCT_FORMAT = { style: "percent", maximumFractionDigits: 0 } as const;

/**
 * A tie's forecast, in the card's footer where the maps go once it is played:
 * the two chances in the order the sides are drawn, the favourite's in full
 * weight. Footer rather than beside each name, because the side rows are
 * measured to hold a name, a rating chip and a score, and a percentage in the
 * score's slot would read as a result.
 */
export function MatchForecast({ chance }: { chance: number }) {
  const { num } = useFormat();
  const { t } = useTranslation("components/tournaments/detail/bracket");
  const pct = num(PCT_FORMAT);
  const first = chance >= 0.5;
  return (
    <span className="flex min-w-0 items-center gap-1" title={t("forecast-hint")}>
      <ChartBarHorizontalIcon className="size-2.5 shrink-0" aria-hidden="true" />
      <span className="truncate">
        {t("forecast")}{" "}
        <span className={cn("tabular-nums", first && "font-semibold text-fd-foreground")}>
          {pct.format(chance)}
        </span>
        {" / "}
        <span className={cn("tabular-nums", !first && "font-semibold text-fd-foreground")}>
          {pct.format(1 - chance)}
        </span>
      </span>
    </span>
  );
}
