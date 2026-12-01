"use client";

import type { ReactNode } from "react";
import { GlossaryHeadTooltip } from "@/components/glossary/head-tooltip";
import { cn } from "@/lib/utils";

/**
 * A plain (unsorted) column heading held to one line, as the sortable ones are:
 * cut with an ellipsis when the column is narrower than the words, and read
 * whole in the tooltip, with the column's own hint under it when it has one.
 *
 * `className` must carry a width cap (`max-w-20`...): in a table sized from
 * its content, a heading that does not wrap otherwise widens its column instead
 * of being cut. `data-head-label` is what the tooltip measures.
 */
export function HeadLabel({
  label,
  tip,
  className,
}: {
  label: string;
  tip?: ReactNode;
  className?: string;
}) {
  return (
    <GlossaryHeadTooltip label={label} tip={tip}>
      <span data-head-label className={cn("block truncate", className)}>
        {label}
      </span>
    </GlossaryHeadTooltip>
  );
}
