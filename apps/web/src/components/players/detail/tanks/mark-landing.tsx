"use client";

import type { PlayerTankMarkLanding } from "@unicum.gg/shared";
import { MOE_COLORS, MoEIcon } from "@/components/tanks/moe-icon";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { styles } from "@/lib/styles";

/**
 * When this player's mark on the vehicle entered our data: the battles it took
 * and the date, read from the record the vehicle's Marks tab lists and printed
 * by the same rule. Both are upper bounds, since Wargaming dates no mark: shown
 * bare when we saw it land, and behind a "≤" when it was already there the
 * first time we read the vehicle, where the figure is when we started looking.
 *
 * The markup is the record blocks' own (a heading, then label and value on
 * dotted leaders), drawn here rather than through them because those rows are
 * labelled from the stat catalogue and these two are not stats.
 */
export function TankMarkLanding({ landing }: { landing: PlayerTankMarkLanding }) {
  const { t } = useTranslation("components/players/detail/tanks/detail-panel");
  const { num, date } = useFormat();
  const bound = landing.observed ? "" : "≤ ";
  const markedAt = landing.markedAt ? new Date(landing.markedAt) : null;
  const markedOn = markedAt ? date("d MMM yyyy").format(markedAt) : null;
  const battles = num().format(landing.markedBy);
  const marks = Math.min(3, Math.max(1, landing.marks)) as 1 | 2 | 3;

  const rows: { label: string; value: React.ReactNode; tip: string }[] = [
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
    <div>
      <div className="mb-1.5 flex min-h-8 items-center justify-between gap-3">
        <h4 className="text-sm font-semibold">{t("mark-landing")}</h4>
        <span title={t("mark-landing-marks", { count: landing.marks })}>
          <MoEIcon bars={marks} color={MOE_COLORS[marks]} />
        </span>
      </div>
      <dl className="flex flex-col gap-0.5">
        {rows.map((r) => (
          <div
            key={r.label}
            title={r.tip}
            className="flex items-baseline gap-2 text-sm"
          >
            <dt className={styles.mutedText}>{r.label}</dt>
            <span
              aria-hidden
              className="mb-1 flex-1 self-end border-b border-dotted border-fd-border"
            />
            <dd className="font-medium whitespace-nowrap tabular-nums">
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className={`mt-1.5 text-xs ${styles.mutedText}`}>
        {t(
          landing.observed
            ? "mark-landing-note-observed"
            : "mark-landing-note-unobserved",
        )}
      </p>
    </div>
  );
}
