"use client";

import type { CalendarMonth as Month } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { useMemo } from "react";
import { Panel, PanelContent, PanelHeader, PanelSeparator, PanelTitle } from "@/components/panel";
import { useHydrated } from "@/hooks/use-hydrated";
import { useTranslation } from "@/hooks/use-translation";
import { CalendarEntryCard, type CalendarEntry } from "./entry-card";
import { CalendarMonth } from "./month";

/**
 * A month's page below its heading: the month as a grid, then every entry of
 * it in full, oldest first. The countdowns read the render instant until
 * hydration, like the calendar's own board, so the server's HTML and the first
 * client render agree.
 */
export function CalendarMonthBoard({
  entries,
  region,
  month,
  renderedAt,
  recordedSince,
}: {
  entries: CalendarEntry[];
  region: Region;
  month: Month;
  renderedAt: Date;
  recordedSince: Date | null;
}) {
  const { t } = useTranslation("components/calendar/month-board");
  const hydrated = useHydrated();
  const now = useMemo(() => (hydrated ? new Date() : renderedAt), [hydrated, renderedAt]);
  const sorted = useMemo(
    () => [...entries].sort((a, b) => a.start.getTime() - b.start.getTime()),
    [entries],
  );

  return (
    <>
      <CalendarMonth
        entries={sorted}
        now={now}
        region={region}
        month={month}
        recordedSince={recordedSince}
      />
      <PanelSeparator />
      <Panel>
        <PanelHeader>
          <PanelTitle>
            {t("entries")}
            {sorted.length > 0 ? (
              <span className="ml-2 text-fd-muted-foreground">{sorted.length}</span>
            ) : null}
          </PanelTitle>
        </PanelHeader>
        <PanelContent className="p-0">
          {sorted.length === 0 ? (
            <p className="px-4 py-6 text-sm text-fd-muted-foreground">{t("empty")}</p>
          ) : (
            <div className="divide-y divide-fd-border">
              {sorted.map((entry) => (
                <CalendarEntryCard key={entry.id} entry={entry} now={now} fullText />
              ))}
            </div>
          )}
        </PanelContent>
      </Panel>
    </>
  );
}
