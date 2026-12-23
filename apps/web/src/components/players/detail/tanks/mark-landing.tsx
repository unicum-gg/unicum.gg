"use client";

import type { PlayerTankMarkLanding } from "@unicum.gg/shared";
import { MOE_COLORS, MoEIcon } from "@/components/tanks/moe-icon";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { LandingBlock, type LandingRow } from "./landing-block";

/**
 * When this player's mark on the vehicle entered our data: the battles it took
 * and the date, read from the record the vehicle's Marks tab lists and printed
 * by the same rule. Both are upper bounds, since Wargaming dates no mark: shown
 * bare when we saw it land, and behind a "≤" when it was already there the
 * first time we read the vehicle, where the figure is when we started looking.
 */
export function TankMarkLanding({ landing }: { landing: PlayerTankMarkLanding }) {
  const { t } = useTranslation("components/players/detail/tanks/detail-panel");
  const { num, date } = useFormat();
  const bound = landing.observed ? "" : "≤ ";
  const markedAt = landing.markedAt ? new Date(landing.markedAt) : null;
  const markedOn = markedAt ? date("d MMM yyyy").format(markedAt) : null;
  const battles = num().format(landing.markedBy);
  const marks = Math.min(3, Math.max(1, landing.marks)) as 1 | 2 | 3;

  const rows: LandingRow[] = [
    {
      label: t("mark-landing-battles"),
      value: `${bound}${battles}`,
      tip: t(
        landing.observed
          ? "mark-landing-battles-observed"
          : "mark-landing-battles-unobserved",
        { battles },
      ),
    },
  ];
  if (markedOn) {
    rows.push({
      label: t("mark-landing-date"),
      value: `${bound}${markedOn}`,
      tip: t(
        landing.observed
          ? "mark-landing-date-observed"
          : "mark-landing-date-unobserved",
        { date: markedOn },
      ),
    });
  }

  return (
    <LandingBlock
      title={t("mark-landing")}
      badge={
        <span title={t("mark-landing-marks", { count: landing.marks })}>
          <MoEIcon bars={marks} color={MOE_COLORS[marks]} />
        </span>
      }
      rows={rows}
      note={t(
        landing.observed
          ? "mark-landing-note-observed"
          : "mark-landing-note-unobserved",
      )}
    />
  );
}
