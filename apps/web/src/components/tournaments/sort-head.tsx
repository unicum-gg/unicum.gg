"use client";

import type { ReactNode } from "react";
import {
  CaretDownIcon,
  CaretUpDownIcon,
  CaretUpIcon,
} from "@phosphor-icons/react";
import { GlossaryHeadTooltip } from "@/components/glossary/head-tooltip";
import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { SortDirection, type SortState } from "./sort-state";

export {
  compareValues,
  nextSort,
  readSortFromUrl,
  SortDirection,
  type SortState,
  writeSortToUrl,
} from "./sort-state";

/**
 * A sortable heading, in the shape the leaderboards use: the padding stays on
 * the cell and the button is inline, so a sortable column is exactly as tall as
 * a plain one.
 */
export function SortHead<C extends string>({
  column,
  state,
  onToggle,
  className,
  label,
  children,
}: {
  column: C;
  state: SortState<C>;
  onToggle: (column: C) => void;
  className?: string;
  /** Glossary term this heading stands for, when it is not the plain text. */
  label?: string;
  children: ReactNode;
}) {
  const active = state?.column === column;
  const Icon = active
    ? state.direction === SortDirection.Asc
      ? CaretUpIcon
      : CaretDownIcon
    : CaretUpDownIcon;
  return (
    <TableHead className={className}>
      <GlossaryHeadTooltip
        label={label ?? (typeof children === "string" ? children : undefined)}
      >
        <button
          type="button"
          onClick={() => onToggle(column)}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1.5 max-w-full min-w-0 font-medium select-none hover:text-foreground",
            active && "text-foreground",
          )}
        >
          {/* `data-head-label` is what the tooltip measures: it shows the full
            heading only when the column really cut it. */}
      <span data-head-label className="truncate">
        {children}
      </span>
          <Icon
            weight="bold"
            className={cn("size-3.5 shrink-0", active ? "opacity-100" : "opacity-40")}
          />
        </button>
      </GlossaryHeadTooltip>
    </TableHead>
  );
}
