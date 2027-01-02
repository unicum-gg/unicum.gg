"use client";

import { TargetIcon } from "@phosphor-icons/react/dist/ssr";
import type { Region } from "@unicum.gg/wargaming";
import Link from "@/components/link";
import { Panel, PanelContent, PanelHeader, PanelTitle } from "@/components/panel";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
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
      <PanelContent className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="flex flex-col gap-5">
          {tournament && (
            <div>
              <div className="text-xs uppercase tracking-wide text-fd-muted-foreground">
                {t("this-tournament")}
              </div>
              <div className="mt-1 text-3xl font-semibold tabular-nums">
                {count.format(tournament.correct)}
                <span className="text-fd-muted-foreground">/{count.format(tournament.matches)}</span>
              </div>
              <p className="text-sm text-fd-muted-foreground">
                {t("this-tournament-line", {
                  share: pct.format(tournament.correct / tournament.matches),
                })}
              </p>
            </div>
          )}
          {overall && (
            <div>
              <div className="text-xs uppercase tracking-wide text-fd-muted-foreground">
                {t("last-year")}
              </div>
              <div className="mt-1 text-3xl font-semibold tabular-nums">
                {pct.format(overall.correct / overall.matches)}
              </div>
              <p className="text-sm text-fd-muted-foreground">
                {t("last-year-line", { matches: count.format(overall.matches) })}
              </p>
            </div>
          )}
          <p className="text-xs text-fd-muted-foreground">{t("method")}</p>
        </div>
        {overall && overall.bands.length > 0 && (
          <div className="min-w-0">
            <div className="mb-2 text-xs uppercase tracking-wide text-fd-muted-foreground">
              {t("calibration")}
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("announced")}</TableHead>
                  <TableHead className="text-right">{t("ties")}</TableHead>
                  <TableHead className="text-right">{t("favourite-won")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overall.bands.map((b) => (
                  <TableRow key={b.from}>
                    <TableCell className="tabular-nums">{pct.format(b.predicted)}</TableCell>
                    <TableCell className="text-right tabular-nums">{count.format(b.matches)}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {pct.format(b.won)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="mt-2 text-xs text-fd-muted-foreground">{t("calibration-hint")}</p>
          </div>
        )}
      </PanelContent>
    </Panel>
  );
}
