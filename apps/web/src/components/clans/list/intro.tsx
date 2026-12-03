"use client";

import { Interpolate } from "@/components/interpolate";
import { Period, usePeriod } from "@/hooks/use-period";
import { useRatingMetric } from "@/hooks/use-rating-metric";
import { useTranslation } from "@/hooks/use-translation";
import { RATING_METRICS, isWnRatingMetric } from "@unicum.gg/shared";

/** The metric named in a sentence, one span per metric, CSS showing one. */
function MetricInline() {
  const { t } = useTranslation("components/clans/list/view");
  return (
    <>
      {RATING_METRICS.map((m) => (
        <span key={m} data-rating-col={m}>
          {t(m)}
        </span>
      ))}
    </>
  );
}

/**
 * The clan landing's intro sentence, which says what the board below ranks
 * and under which floors, so it follows the window picked in the board's
 * title. The prerendered page is the lifetime board, so the server's sentence
 * is the lifetime one and the 30-day one swaps in after hydration, when the
 * board under it swaps its rows.
 */
export function TopClansIntro({
  variant,
  region,
  language,
}: {
  variant: "all" | "language" | "strict";
  region: string;
  language: string;
}) {
  const { t } = useTranslation("components/clans/list/view");
  const [period] = usePeriod();
  const { metric } = useRatingMetric();
  // A WN rating is the window's own, PR and WTR are the current figure of the
  // members active inside it (see `RatingMetric`), so the two read differently.
  const recentKey = isWnRatingMetric(metric) ? "intro-period" : "intro-period-account";
  const template =
    period === Period.Overall
      ? t(`intro.${variant}`, { region, language })
      : t(`${recentKey}.${variant}`, { region, language });
  return <Interpolate template={template} values={{ metric: <MetricInline /> }} />;
}
