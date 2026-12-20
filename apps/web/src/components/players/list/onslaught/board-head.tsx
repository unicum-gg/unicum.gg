"use client";

import { GlossaryLabel } from "@/components/glossary/label";
import { OnslaughtSortHead } from "@/components/players/list/onslaught/sort-head";
import {
  OnslaughtSortCol,
  type OnslaughtSortState,
} from "@/components/players/list/onslaught/row";
import { TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OWN_ROW_GHOST_HEAD } from "@/components/own-row/style";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/use-translation";

/**
 * The standings' column row.
 *
 * Its own file because the board it belongs to is the page's whole subject and
 * was running past the length this project keeps a file to, and because this is
 * the one part of it that is purely the column list: what each column is called
 * and which of them a click re-sorts the board by.
 *
 * It reads its own strings rather than taking them, since both namespaces are
 * already in this route's scope and threading two `t` functions through a prop
 * is how a heading ends up read from the wrong catalogue.
 */
/** The board's table layout, shared with the reader's floating row. */
export const ONSLAUGHT_TABLE_CLASS = cn(
  "my-0! table-fixed",
  "[&_td]:min-w-0 [&_td]:py-2!",
  "[&_tbody_td:first-child]:pl-4! [&_tbody_td:last-child]:pr-4!",
  "[&_thead_th:first-child]:pl-4! [&_thead_th:last-child]:pr-4!",
);

export function OnslaughtBoardHead({
  sort,
  setSort,
  ghost = false,
}: {
  sort: OnslaughtSortState;
  setSort: (sort: OnslaughtSortState) => void;
  /** Render as the floating row's invisible layout header. */
  ghost?: boolean;
}) {
  const { t } = useTranslation("components/players/list/onslaught/view");
  const { t: tOwn } = useTranslation("components/players/list/onslaught/board");
  return (
    <TableHeader {...(ghost ? OWN_ROW_GHOST_HEAD : {})}>
      <TableRow>
        <TableHead className="w-16 text-center!">#</TableHead>
        <TableHead>{t("columns.player")}</TableHead>
        <TableHead className="hidden w-28 text-right! sm:table-cell">
          {/* The mode's own ladder, not a leaderboard position: the
          row's number is in the first column. */}
          <GlossaryLabel label={tOwn("onslaught")}>
            {t("columns.rank")}
          </GlossaryLabel>
        </TableHead>
        {/* The rates, folded from our own captures. Ahead of the two
        figures the source itself publishes, which keep the last
        columns they have always held, and hidden on a narrow screen:
        they are what this board adds, not what it is. */}
        <OnslaughtSortHead
          col={OnslaughtSortCol.BattlesPerDay}
          sort={sort}
          setSort={setSort}
          className="hidden w-32 xl:table-cell"
        >
          {t("columns.battles-per-day")}
        </OnslaughtSortHead>
        <OnslaughtSortHead
          col={OnslaughtSortCol.PointsPerDay}
          sort={sort}
          setSort={setSort}
          className="hidden w-32 xl:table-cell"
        >
          {t("columns.points-per-day")}
        </OnslaughtSortHead>
        <OnslaughtSortHead
          col={OnslaughtSortCol.PointsPerBattle}
          sort={sort}
          setSort={setSort}
          className="hidden w-32 xl:table-cell"
        >
          {t("columns.points-per-battle")}
        </OnslaughtSortHead>
        <OnslaughtSortHead
          col={OnslaughtSortCol.Battles}
          sort={sort}
          setSort={setSort}
          className="w-24"
        >
          {t("columns.battles")}
        </OnslaughtSortHead>
        <OnslaughtSortHead
          col={OnslaughtSortCol.Rating}
          sort={sort}
          setSort={setSort}
          className="w-32"
        >
          {t("columns.rating")}
        </OnslaughtSortHead>
      </TableRow>
    </TableHeader>
  );
}
