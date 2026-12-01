"use client";

import { useFormat } from "@/hooks/use-format";
import {
  CaretDownIcon,
  CaretUpDownIcon,
  CaretUpIcon,
} from "@phosphor-icons/react";
import { GlossaryHeadTooltip } from "@/components/glossary/head-tooltip";
import { TableCell, TableHead, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  type ClanMemberStats,
  RATING_COLOR_CLASS,
  type RatingColor,
} from "@unicum.gg/shared";

// The members table's building blocks: its sort model, its sortable heading,
// its rating cell and its loading row, kept apart from the table so the table
// itself stays readable.

export const INT_FORMAT = { maximumFractionDigits: 0 } as const;
export const DEC_FORMAT = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
} as const;
export const PCT_FORMAT = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
} as const;

export enum SortColumn {
  Name = "name",
  Role = "role",
  WN7 = "wn7",
  WN730d = "wn7_30d",
  WN8 = "wn8",
  WN830d = "wn8_30d",
  WNX = "wnx",
  WNX30d = "wnx_30d",
  PR = "pr",
  WTR = "wtr",
  WR = "wr",
  Battles = "battles",
  Joined = "joined",
}

export enum SortDirection {
  Asc = "asc",
  Desc = "desc",
}

export type SortState = { column: SortColumn; direction: SortDirection } | null;

function getSortValue(
  m: ClanMemberStats,
  column: SortColumn,
): number | string {
  switch (column) {
    case SortColumn.Name:
      return m.name.toLowerCase();
    case SortColumn.Role:
      // roleRank is the ClanRole enum index (0 = commander), so negate it to
      // make "descending" mean most senior first like every other column.
      return -m.roleRank;
    case SortColumn.WN7:
      return m.wn7 ?? -1;
    case SortColumn.WN730d:
      return m.wn730d ?? -1;
    case SortColumn.WN8:
      return m.wn8 ?? -1;
    case SortColumn.WN830d:
      return m.wn830d ?? -1;
    case SortColumn.WNX:
      return m.wnx ?? -1;
    case SortColumn.WNX30d:
      return m.wnx30d ?? -1;
    // Optional on the member: absent from a roster cached before they were served.
    case SortColumn.PR:
      return m.pr ?? -1;
    case SortColumn.WTR:
      return m.wtr ?? -1;
    case SortColumn.WR:
      return m.overall?.winsPercentage ?? -1;
    case SortColumn.Battles:
      return m.overall?.battles ?? -1;
    case SortColumn.Joined:
      // Bigger daysInClan = joined longer ago. Sorting descending shows the
      // oldest members first, which matches what `Joined` usually means.
      return m.daysInClan;
  }
}

export function compareMembers(
  a: ClanMemberStats,
  b: ClanMemberStats,
  state: SortState,
): number {
  if (!state) {
    if (a.roleRank !== b.roleRank) return a.roleRank - b.roleRank;
    return (b.personalRating ?? -1) - (a.personalRating ?? -1);
  }
  const mul = state.direction === SortDirection.Asc ? 1 : -1;
  const av = getSortValue(a, state.column);
  const bv = getSortValue(b, state.column);
  const cmp =
    typeof av === "string" && typeof bv === "string"
      ? av.localeCompare(bv)
      : (av as number) - (bv as number);
  // Within the same role, keep the best-rated members first so the default
  // Role sort matches the commander-first, then personal-rating order.
  if (cmp === 0 && state.column === SortColumn.Role) {
    return (b.personalRating ?? -1) - (a.personalRating ?? -1);
  }
  return mul * cmp;
}

export function SortableHead({
  column,
  state,
  onToggle,
  align = "start",
  /** The glossary term this column is about, when the heading no longer spells
   * it: the heading is translated, the term is the English name the anchors are
   * keyed by. */
  term,
  ratingCol,
  wnCol,
  hideOnMobile,
  headClassName,
  children,
}: {
  column: SortColumn;
  state: SortState;
  onToggle: (col: SortColumn) => void;
  align?: "start" | "end";
  term?: string;
  /** Shown when this is the reader's metric (`data-rating-col`). */
  ratingCol?: string;
  /** Shown when this is the reader's WN fallback (`data-rating-wn-col`): the
   * 30-day columns, which have no PR or WTR. */
  wnCol?: string;
  hideOnMobile?: boolean;
  headClassName?: string;
  children: React.ReactNode;
}) {
  const active = state?.column === column;
  const Icon = active
    ? state.direction === SortDirection.Asc
      ? CaretUpIcon
      : CaretDownIcon
    : CaretUpDownIcon;
  const button = (
    <button
      type="button"
      onClick={() => onToggle(column)}
      className={cn(
        "flex w-full cursor-pointer items-center gap-1.5 px-3 py-2 text-left font-medium select-none hover:text-foreground",
        align === "end" && "justify-end",
        active ? "text-foreground" : "",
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
  );
  return (
    <TableHead
      data-rating-col={ratingCol}
      data-rating-wn-col={wnCol}
      className={cn(
        "p-0",
        hideOnMobile && "hidden sm:table-cell",
        headClassName,
      )}
    >
      <GlossaryHeadTooltip
        label={term ?? (typeof children === "string" ? children : undefined)}
      >
        {button}
      </GlossaryHeadTooltip>
    </TableHead>
  );
}

export function RatingCell({
  value,
  color,
  ratingCol,
  wnCol,
  integer = false,
}: {
  value: number | null;
  color: RatingColor | null;
  ratingCol?: string;
  wnCol?: string;
  /** Wargaming's ratings are whole numbers and read wrong with two decimals. */
  integer?: boolean;
}) {
  const { num } = useFormat();
  if (value === null) {
    return (
      <TableCell
        data-rating-col={ratingCol}
        data-rating-wn-col={wnCol}
        className="text-right text-muted-foreground tabular-nums"
      >
        —
      </TableCell>
    );
  }
  return (
    <TableCell
      data-rating-col={ratingCol}
      data-rating-wn-col={wnCol}
      className={cn(
        "text-right tabular-nums",
        color && RATING_COLOR_CLASS[color],
      )}
    >
      {num(integer ? INT_FORMAT : DEC_FORMAT).format(value)}
    </TableCell>
  );
}

// One placeholder row matching the columns (same alignment + rating-column
// tags, so the rating-column toggle keeps the skeleton aligned with the header).
// Each bar sits in an h-6 line-box so the row matches the real 24px content
// height (name line-height / LiveBadge) instead of collapsing to the bar height.
export function MemberRowSkeleton() {
  const bar = (w: string, justify = "justify-end") => (
    <div className={cn("flex h-6 items-center", justify)}>
      <Skeleton className={cn("h-4", w)} />
    </div>
  );
  const rating = (col: string) => (
    <TableCell key={col} data-rating-col={col}>
      {bar("w-10")}
    </TableCell>
  );
  const recent = (col: string) => (
    <TableCell key={col} data-rating-wn-col={col}>
      {bar("w-10")}
    </TableCell>
  );
  return (
    <TableRow>
      <TableCell>{bar("w-4")}</TableCell>
      <TableCell>{bar("w-28", "justify-start")}</TableCell>
      <TableCell className="hidden sm:table-cell">
        {bar("w-16", "justify-start")}
      </TableCell>
      {rating("wn7")}
      {recent("wn7-30d")}
      {rating("wn8")}
      {recent("wn8-30d")}
      <TableCell className="max-[480px]:hidden">{bar("w-10")}</TableCell>
      {rating("wnx")}
      {rating("pr")}
      {rating("wtr")}
      {recent("wnx-30d")}
      <TableCell className="hidden sm:table-cell">{bar("w-12")}</TableCell>
      <TableCell className="hidden sm:table-cell">{bar("w-16")}</TableCell>
    </TableRow>
  );
}
