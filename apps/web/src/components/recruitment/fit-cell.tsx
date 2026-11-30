"use client";

import { Hint } from "@/components/hint";
import { TableCell } from "@/components/ui/table";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import {
  FitBand,
  RATING_COLOR_CLASS,
  RatingColor,
  fitBand,
  type RecruitmentFit,
} from "@unicum.gg/shared";

/**
 * The fit's colour, borrowed from the rating ladder so a reader who knows that
 * green means good on every other column reads this one without a legend.
 */
const FIT_COLOR: Record<FitBand, RatingColor> = {
  [FitBand.Great]: RatingColor.VeryGood,
  [FitBand.Good]: RatingColor.Good,
  [FitBand.Fair]: RatingColor.Average,
  [FitBand.Poor]: RatingColor.BelowAvg,
};

const PCT = { style: "percent", maximumFractionDigits: 0 } as const;

/**
 * One pairing's score, painted like a rating cell, with the three axes it is
 * made of on hover: a single number is what sorts the list, but "why this clan"
 * is the question a reader actually has.
 */
export function FitCell({
  fit,
  className,
}: {
  fit: RecruitmentFit | null;
  className?: string;
}) {
  const { num } = useFormat();
  const { t } = useTranslation("components/recruitment/fit-cell");
  if (!fit) {
    return (
      <TableCell className={cn("text-right text-muted-foreground", className)}>
        —
      </TableCell>
    );
  }
  const band = fitBand(fit.score);
  return (
    <TableCell
      className={cn(
        "text-right font-semibold tabular-nums",
        RATING_COLOR_CLASS[FIT_COLOR[band]],
        className,
      )}
    >
      <Hint
        side="left"
        content={
          <div className="space-y-1 text-left">
            <div className="font-semibold">{t(`band.${band}`)}</div>
            <div>{t("level", { value: num(PCT).format(fit.level) })}</div>
            <div>{t("activity", { value: num(PCT).format(fit.activity) })}</div>
            <div>{t("language", { value: num(PCT).format(fit.language) })}</div>
          </div>
        }
      >
        <span>{num({ maximumFractionDigits: 0 }).format(fit.score)}</span>
      </Hint>
    </TableCell>
  );
}
