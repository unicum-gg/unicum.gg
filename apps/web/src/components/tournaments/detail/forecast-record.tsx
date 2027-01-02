"use client";

import type { ReactNode } from "react";
import { TargetIcon } from "@phosphor-icons/react/dist/ssr";
import type { Region } from "@unicum.gg/wargaming";
import Link from "@/components/link";
import { Panel, PanelContent, PanelHeader, PanelTitle } from "@/components/panel";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import type { TournamentForecastRecord } from "./record";

const PCT_FORMAT = { style: "percent", maximumFractionDigits: 0 } as const;

/**
 * How often the forecast is right, beside the forecast itself.
 *
 * A chance printed on its own asks to be believed; printed beside its record it
 * can be checked. So the panel says two things, both measured the same way
 * (each tie against the forecast it had BEFORE its tournament began): how this
 * tournament's decided ties went, and the trailing year with its calibration,
 * which is what makes a "70%" mean seven in ten rather than "probably".
 */
export function ForecastRecordPanel({
  region,
  record,
}: {
  region: Region;
  record: TournamentForecastRecord;
}) {
  const { t } = useTranslation("components/tournaments/detail/forecast-record");
  const { num } = useFormat();
  const pct = num(PCT_FORMAT);
  const count = num();
  const { overall, tournament } = record;
  if (!overall && !tournament) return null;

  return (
    <Panel>
      <PanelHeader
        screenLines={false}
        className="flex flex-wrap items-center justify-between gap-2 border-b border-fd-border"
      >
        <PanelTitle className="flex items-center gap-2">
          <TargetIcon className="size-4 shrink-0" aria-hidden="true" />
          {t("title")}
        </PanelTitle>
        <Link
          href={ROUTES.PLAYERS_TOURNAMENTS(region)}
          className="text-xs text-fd-muted-foreground underline-offset-2 hover:underline"
        >
          {t("rating-link")}
        </Link>
      </PanelHeader>
      {/* Cells on one-pixel rules, border against border, as the marks panel
          draws its columns: no table, no card, the grid is the structure. */}
      <PanelContent className="p-0">
        <div className="grid gap-px bg-fd-border sm:grid-cols-2">
          {tournament && (
            <Cell label={t("this-tournament")}>
              <div className="text-3xl font-semibold tabular-nums">
                {count.format(tournament.correct)}
                <span className="text-fd-muted-foreground">/{count.format(tournament.matches)}</span>
              </div>
              <p className="text-sm text-fd-muted-foreground">
                {t("this-tournament-line", {
                  share: pct.format(tournament.correct / tournament.matches),
                })}
              </p>
            </Cell>
          )}
          {overall && (
            <Cell label={t("last-year")} className={cn(!tournament && "sm:col-span-2")}>
              <div className="text-3xl font-semibold tabular-nums">
                {pct.format(overall.correct / overall.matches)}
              </div>
              <p className="text-sm text-fd-muted-foreground">
                {t("last-year-line", { matches: count.format(overall.matches) })}
              </p>
            </Cell>
          )}
        </div>
        {overall && overall.bands.length > 0 && (
          <>
            <div className="border-y border-fd-border bg-fd-card px-4 py-2 text-sm font-semibold">
              {t("calibration")}
            </div>
            <div className="grid grid-cols-2 gap-px bg-fd-border sm:grid-cols-5 max-sm:[&>:last-child:nth-child(odd)]:col-span-2">
              {overall.bands.map((b) => (
                <Cell key={b.from} label={t("announced-at", { share: pct.format(b.predicted) })}>
                  <div className="text-xl font-semibold tabular-nums">{pct.format(b.won)}</div>
                  <p className="text-xs text-fd-muted-foreground">
                    {t("favourite-won-of", { matches: count.format(b.matches) })}
                  </p>
                </Cell>
              ))}
            </div>
          </>
        )}
        <div className="space-y-1 border-t border-fd-border bg-fd-card px-4 py-3 text-xs text-fd-muted-foreground">
          {overall && overall.bands.length > 0 && <p>{t("calibration-hint")}</p>}
          <p>{t("method")}</p>
        </div>
      </PanelContent>
    </Panel>
  );
}

/** One labelled figure on the panel's grid, filled so the rules show between. */
function Cell({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1 bg-fd-card px-4 py-3", className)}>
      <div className="text-xs uppercase tracking-wide text-fd-muted-foreground">{label}</div>
      {children}
    </div>
  );
}
