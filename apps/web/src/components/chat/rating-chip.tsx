"use client";

import {
  RATING_COLOR_CLASS,
  RATING_COLOR_NICKNAME,
  type RatingColor,
  mrColor,
  prColor,
  strongholdRatingBattlesColor,
  strongholdRatingColor,
  winrateColor,
  wn7Color,
  wn8Color,
  wnxColor,
  wtrColor,
} from "@unicum.gg/shared";
import { isValidElement, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The band of each metric the assistant may tag, the same functions every
 * rating cell on the site is painted with. */
const BANDS: Record<string, (value: number) => RatingColor> = {
  wn7: wn7Color,
  wn8: wn8Color,
  wnx: wnxColor,
  pr: prColor,
  wtr: wtrColor,
  mr: mrColor,
  sr: strongholdRatingColor,
  srb: strongholdRatingBattlesColor,
  // Written as a percentage ("56.3 %") or a fraction (0.563).
  winrate: (value) => winrateColor(value > 1 ? value / 100 : value),
};

/** The number in a figure as the model wrote it, in any locale's way:
 * "2 450", "2,450", "2.450", "56,3 %". */
function parse(text: string): number | null {
  const cleaned = text.replace(/[\s\u00a0\u202f%]/g, "");
  // Groups of exactly three digits behind a single kind of separator are
  // thousands ("2,450" in English, "2.450" in German): no rating or win rate
  // is written to three decimals. Otherwise a comma is a decimal one.
  const normal = /^[1-9]\d{0,2}([,.])\d{3}(\1\d{3})*$/.test(cleaned)
    ? cleaned.replace(/[,.]/g, "")
    : cleaned.replace(/,/g, ".").replace(/\.(?=.*\.)/g, "");
  const value = Number.parseFloat(normal);
  return Number.isFinite(value) ? value : null;
}

/** The text inside, through any elements around it: while an answer is
 * written, every word arrives wrapped in its own animated span. */
function textOf(children: ReactNode): string {
  if (typeof children === "string" || typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(children)) return textOf(children.props.children);
  return "";
}

/**
 * A rating the assistant quoted, painted in the band the site paints it in
 * everywhere else, with the community's name for the band on hover. A figure
 * it cannot read, or a metric it does not know, is left as plain text.
 */
export function RatingChip({ metric, children }: { metric?: string; children?: ReactNode }) {
  const band = metric ? BANDS[metric.toLowerCase()] : undefined;
  const value = parse(textOf(children));
  if (!band || value === null) return <>{children}</>;
  const color = band(value);
  return (
    <span
      title={RATING_COLOR_NICKNAME[color]}
      className={cn("rounded px-1.5 py-0.5 font-semibold tabular-nums", RATING_COLOR_CLASS[color])}
    >
      {children}
    </span>
  );
}
