"use client";

import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { RatingReliability, ratingReliability } from "@unicum.gg/shared";

const LEVELS = [RatingReliability.Low, RatingReliability.Medium, RatingReliability.High];

/**
 * How far a competitive rating can be trusted, as three cells filled up to its
 * level. Read from the match count rather than from the model's own variance,
 * which stays wide on purpose (see `@unicum.gg/shared` `competitive-rating`):
 * a range built from it would print "2,530 to 4,498" beside every name.
 */
export function RatingReliabilityCells({ matches }: { matches: number }) {
  const { t } = useTranslation("components/tournaments/rating-reliability");
  const level = ratingReliability(matches);
  const label = t(`level.${level}`);
  return (
    <span
      className="inline-flex items-center gap-0.5 align-middle"
      title={t("hint", { level: label, matches })}
      aria-label={label}
      role="img"
    >
      {LEVELS.map((l) => (
        <span
          key={l}
          className={cn(
            "h-2.5 w-2.5 border border-fd-border",
            l <= level && "border-brand bg-brand",
          )}
        />
      ))}
    </span>
  );
}
