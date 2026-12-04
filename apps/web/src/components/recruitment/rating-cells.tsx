"use client";

import { HeadLabel } from "@/components/head-label";
import { TableCell, TableHead } from "@/components/ui/table";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import {
  RATING_METRICS,
  WN_RATING_METRICS,
  ratingColorClass,
  type RatingMetric,
} from "@unicum.gg/shared";

const INT = { maximumFractionDigits: 0 } as const;

/**
 * One cell per rating metric, of which the document's `data-rating-metric`
 * shows the reader's pick, so the prerendered table is the same for every
 * visitor whatever their cookie says. The marks board draws its ratings the
 * same way and says why the gating sits on the cell rather than inside it.
 */
export function RatingCells({
  ratings,
  className,
}: {
  ratings: Record<RatingMetric, number | null | undefined>;
  className?: string;
}) {
  const { num } = useFormat();
  return (
    <>
      {RATING_METRICS.map((metric) => {
        const value = ratings[metric] ?? null;
        return (
          <TableCell
            key={metric}
            data-rating-col={metric}
            className={cn(
              "text-right font-semibold tabular-nums",
              value == null
                ? "text-muted-foreground"
                : ratingColorClass(metric, value),
              className,
            )}
          >
            {value == null ? "—" : num(INT).format(value)}
          </TableCell>
        );
      })}
    </>
  );
}

/** The heading over `RatingCells`, gated the same way so the column that
 * shows always has its own name above it. `label` rewrites the metric's name
 * (the clan finder's "Median WNX"), and `tip` says what the figure is. */
export function RatingHeads({
  className,
  label,
  tip,
}: {
  className?: string;
  label?: (metric: string) => string;
  tip?: string;
}) {
  const { t } = useTranslation("components/players/list/view");
  return (
    <>
      {RATING_METRICS.map((metric) => {
        const name = label ? label(t(metric)) : t(metric);
        return (
          <TableHead
            key={metric}
            data-rating-col={metric}
            className={cn("w-20 text-right!", className)}
          >
            {tip ? <HeadLabel label={name} tip={tip} /> : name}
          </TableHead>
        );
      })}
    </>
  );
}

/** The keys a row carries its 30-day ratings under. */
export type RecentRatingRow = {
  wn7_30d?: number | null;
  wn8_30d?: number | null;
  wnx_30d?: number | null;
};

/**
 * The 30-day rating, one cell per WN metric, gated on `data-rating-wn-col`: a
 * window has no PR or WTR, so a reader who picked either sees the WNX of those
 * 30 days, and the heading names it. Optional fields, because a page
 * prerendered before the columns existed hands rows without them.
 */
export function RecentRatingCells({
  row,
  className,
}: {
  row: RecentRatingRow;
  className?: string;
}) {
  const { num } = useFormat();
  return (
    <>
      {WN_RATING_METRICS.map((metric) => {
        const value = row[`${metric}_30d`] ?? null;
        return (
          <TableCell
            key={metric}
            data-rating-wn-col={`${metric}-30d`}
            className={cn(
              "text-right font-semibold tabular-nums",
              value == null
                ? "text-muted-foreground"
                : ratingColorClass(metric, value),
              className,
            )}
          >
            {value == null ? "—" : num(INT).format(value)}
          </TableCell>
        );
      })}
    </>
  );
}

/** The heading over `RecentRatingCells`, gated the same way. */
export function RecentRatingHeads({
  className,
  label,
  tip,
}: {
  className?: string;
  label: (metric: string) => string;
  tip?: string;
}) {
  const { t } = useTranslation("components/players/list/view");
  return (
    <>
      {WN_RATING_METRICS.map((metric) => {
        const name = label(t(metric));
        return (
          <TableHead
            key={metric}
            data-rating-wn-col={`${metric}-30d`}
            className={cn("w-24 text-right!", className)}
          >
            {tip ? <HeadLabel label={name} tip={tip} /> : name}
          </TableHead>
        );
      })}
    </>
  );
}
