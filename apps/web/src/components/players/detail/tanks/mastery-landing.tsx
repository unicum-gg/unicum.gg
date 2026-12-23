"use client";

import type { PlayerTankMasteryLanding } from "@unicum.gg/shared";
import { masteryBadgeName } from "@/components/game-name";
import { MoMIcon } from "@/components/tanks/mom-icon";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { LandingBlock, type LandingRow } from "./landing-block";

/**
 * When this player's Mastery Badge on the vehicle entered our data, the marks'
 * block beside it read the same way: the first snapshot carrying the badge,
 * printed bare when a lower one was read first and behind a "≤" when it was
 * already there the first time we read the vehicle.
 *
 * Wargaming reports the best badge ever earned on a vehicle, not how many
 * times, so this dates that best one and nothing else.
 */
export function TankMasteryLanding({
  landing,
}: {
  landing: PlayerTankMasteryLanding;
}) {
  const { t } = useTranslation("components/players/detail/tanks/detail-panel");
  const { t: tGame } = useTranslation("game/vocabulary");
  const { num, date } = useFormat();
  const level = Math.min(4, Math.max(1, landing.level)) as 1 | 2 | 3 | 4;
  const bound = landing.observed ? "" : "≤ ";
  const markedAt = landing.markedAt ? new Date(landing.markedAt) : null;
  const earnedOn = markedAt ? date("d MMM yyyy").format(markedAt) : null;
  const battles = num().format(landing.markedBy);

  const rows: LandingRow[] = [
    { label: t("mastery-landing-badge"), value: masteryBadgeName(level, tGame) },
    {
      label: t("mastery-landing-battles"),
      value: `${bound}${battles}`,
      tip: t(
        landing.observed
          ? "mastery-landing-battles-observed"
          : "mastery-landing-battles-unobserved",
        { battles },
      ),
    },
  ];
  if (earnedOn) {
    rows.push({
      label: t("mastery-landing-date"),
      value: `${bound}${earnedOn}`,
      tip: t(
        landing.observed
          ? "mastery-landing-date-observed"
          : "mastery-landing-date-unobserved",
        { date: earnedOn },
      ),
    });
  }

  return (
    <LandingBlock
      title={tGame("features.marks-of-mastery")}
      // `mx-0`: the icon centres itself by default, which suits a
      // table cell and not the end of a heading row.
      badge={<MoMIcon mastery={level} className="mx-0" />}
      rows={rows}
      note={t(
        landing.observed
          ? "mastery-landing-note-observed"
          : "mastery-landing-note-unobserved",
      )}
    />
  );
}
