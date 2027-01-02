"use client";

import { ChartBarHorizontalIcon, CheckIcon, XIcon } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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

/** A decided tie as the forecast called it before the tournament began. */
export type ForecastCall = { uuid: string; team1Chance: number; team1Won: boolean };

/** A hover that explains, in place, a figure the card has no room to label. */
export function Hint({ children, content }: { children: ReactNode; content: ReactNode }) {
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent className="max-w-64">{content}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/**
 * The pre-tournament call on a decided tie, at the end of the maps row: the
 * favourite's chance and whether it won. This is the forecast checked in
 * place, so a settled bracket reads as its own track record. The hover says
 * what the figure is and who it was about, since the card cannot.
 */
export function MatchCall({
  call,
  favourite,
}: {
  call: ForecastCall;
  /** The favoured side's name, which the hover names. */
  favourite: string | null;
}) {
  const { num } = useFormat();
  const { t } = useTranslation("components/tournaments/detail/bracket");
  const top = Math.max(call.team1Chance, 1 - call.team1Chance);
  const right = call.team1Chance >= 0.5 === call.team1Won;
  const share = num(PCT_FORMAT).format(top);
  const Icon = right ? CheckIcon : XIcon;
  return (
    <Hint
      content={
        <div className="flex flex-col gap-1">
          <p className="font-medium">
            {t(right ? "call-right" : "call-wrong", { share, team: favourite ?? t("tbd") })}
          </p>
          <p className="opacity-80">{t("call-what")}</p>
        </div>
      }
    >
      <span
        className={cn(
          "flex shrink-0 cursor-help items-center gap-0.5 tabular-nums",
          right ? "text-fd-foreground" : "text-fd-muted-foreground line-through decoration-1",
        )}
      >
        <Icon className={cn("size-2.5", right && "text-green-500")} weight="bold" aria-hidden="true" />
        {share}
      </span>
    </Hint>
  );
}

/** A decided tie the forecast had nothing to say about, with the reason. */
export function MatchNoCall() {
  const { t } = useTranslation("components/tournaments/detail/bracket");
  return (
    <Hint content={t("no-call")}>
      <span className="shrink-0 cursor-help text-fd-muted-foreground" aria-label={t("no-call")}>
        –
      </span>
    </Hint>
  );
}
