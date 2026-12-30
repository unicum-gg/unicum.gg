"use client";

import type React from "react";
import { toRoman } from "roman-numerals";
import { useFormat } from "@/hooks/use-format";
import { PlayerName } from "@/components/entity/player-name";
import { identityFromRow } from "@/components/entity/player-identity";
import { Hint } from "@/components/hint";
import { Interpolate } from "@/components/interpolate";
import { OWN_ROW_CLASS, OWN_ROW_GHOST_HEAD } from "@/components/own-row/style";
import { RankingColumnHead } from "@/components/ranking-column-head";
import { RankMedal } from "@/components/rank-medal";
import { RelativeTime } from "@/components/relative-time";
import {
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ROUTES from "@/constants/routes";
import { HeadLabel } from "@/components/head-label";
import { cn } from "@/lib/utils";
import { RecentRatingCell, RecentRatingHead } from "@/components/players/list/recent-rating";
import { useTranslation } from "@/hooks/use-translation";
import {
  MARKS_SORT_TOTAL,
  markCountAtTier,
  marksSortForTier,
  RATING_METRICS,
  ratingColorClass,
  WN_RATING_METRICS,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

/**
 * Tier columns kept on a narrow screen, counted from the top of the list.
 *
 * Which tiers those are is the data's business, not this component's: the list
 * arrives ascending, so the last entries are the top tiers whatever the game
 * decides they are, and tier XI became one of them by existing.
 */
const TIERS_ON_MOBILE = 3;

/** The board's table layout, shared with the reader's floating row. */
export const MARKS_TABLE_CLASS = cn(
  "my-0! table-fixed",
  "[&_td]:min-w-0 [&_td]:py-2!",
  "[&_tbody_td:first-child]:pl-4!",
  "[&_thead_th:first-child]:pl-4!",
);

function tierCellClass(tiers: number[], index: number) {
  return index >= tiers.length - TIERS_ON_MOBILE ? "" : "hidden xl:table-cell";
}

/** One row of the Marks of Excellence board, as `/players/marks` answers it. */
export type MarksRow = {
  account_id: number;
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  battles: number;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  /** Optional: absent on a response cached before the two were served. */
  pr?: number | null;
  wtr?: number | null;
  wn7_30d: number | null;
  wn8_30d: number | null;
  wnx_30d: number | null;
  battles_30d: number | null;
  marks3: number;
  marks3_by_tier: number[];
  marks2: number;
  marks1: number;
  known: number;
  measured_at: string;
  languages: string[];
  is_verified?: boolean;
  is_supporter?: boolean;
  twitch_login?: string | null;
  tournament_wins?: number;
  tournament_featured_wins?: number;
  tournament_best_title?: string | null;
  onslaught_best_tier?: string | null;
  onslaught_best_rank?: number | null;
  onslaught_seasons?: number;
};

/** The rating fields a board row carries, which is all `RatingCells` reads. */
export type BoardRatingRow = Pick<
  MarksRow,
  | "wn7"
  | "wn8"
  | "wnx"
  | "pr"
  | "wtr"
  | "wn7_30d"
  | "wn8_30d"
  | "wnx_30d"
  | "battles_30d"
>;

/**
 * The reader's rating, as one cell per metric of which CSS shows one.
 *
 * The rating boards mount themselves once per metric and let `data-rating-col`
 * pick, which is what keeps their prerendered HTML the same for every visitor
 * whatever their cookie says. Mounting this whole table three times would
 * triple a board whose subject is not the rating at all, so the gating moves
 * down to the cell: all three ship and one is shown.
 *
 * It has to be the CELL and not a span inside it, which is what this was first
 * and what looked wrong. `RATING_COLOR_CLASS` is a BACKGROUND meant to fill a
 * cell edge to edge, and every rating column on the site is drawn that way, so
 * the colours stack into one continuous band down the table. A block span only
 * ever grows to its own content, so on a row made taller by anything else (a
 * player name carrying crests, which is most of them) the colour stopped short
 * of the row's edges and the band came apart into floating chips with gaps
 * between them.
 *
 * Hiding is `display: none`, so the two cells that are not shown leave the row
 * entirely and the one that is lines up with the one heading drawn above it.
 */
export function RatingCells({ row }: { row: BoardRatingRow }) {
  const { num } = useFormat();
  return (
    <>
      {RATING_METRICS.map((metric) => {
        // Absent on a response cached before PR and WTR were served.
        const value = row[metric] ?? null;
        return (
        <TableCell
          key={metric}
          data-rating-col={metric}
          className={cn(
            // Each cell carries its own edge padding rather than relying on
            // the table's `td:last-child` rule: that selector names the last
            // cell in the markup, which is one the CSS may be hiding. On a
            // phone the 30-day column is hidden and this one is the edge.
            "text-right font-semibold tabular-nums max-sm:pr-4!",
            value == null
              ? "text-muted-foreground"
              : ratingColorClass(metric, value),
          )}
        >
          {value == null ? "—" : num(INT_FORMAT).format(value)}
        </TableCell>
        );
      })}
      {/* The rating as the player plays it now, beside the career, as on the
          clan members table: the board ranks by marks either way. WN only, on
          the reader's WN fallback: PR and WTR have no 30-day value. */}
      {WN_RATING_METRICS.map((metric) => (
        <RecentRatingCell
          key={`${metric}-30d`}
          wnCol
          metric={metric}
          value={row[`${metric}_30d`]}
          battles={row.battles_30d}
          className="hidden pr-4! sm:table-cell"
        />
      ))}
    </>
  );
}

/** The headings over `RatingCells`, one per metric and hidden by the same rule
 * as the cells under them, so the column that shows always has its own name
 * above it. */
export function RatingHeads() {
  const { t: tView } = useTranslation("components/players/list/view");
  return (
    <>
      {RATING_METRICS.map((metric) => (
        <TableHead
          key={metric}
          data-rating-col={metric}
          className="w-20 text-right! max-sm:pr-4!"
        >
          {tView(metric)}
        </TableHead>
      ))}
      {WN_RATING_METRICS.map((metric) => (
        <RecentRatingHead
          key={metric}
          wnCol
          metric={metric}
          className="hidden w-20 pr-4! sm:table-cell"
        />
      ))}
    </>
  );
}

/**
 * The board's header row. The floating row renders it too, as a ghost, so its
 * columns take the very widths (and the very rating gating) the board's do.
 */
export function MarksBoardHead({
  tiers,
  sort,
  onSort,
  ghost = false,
}: {
  tiers: number[];
  sort: string;
  onSort: (sort: string) => void;
  /** Render as the floating row's invisible layout header. */
  ghost?: boolean;
}) {
  const { t } = useTranslation("components/players/list/marks/board");
  const { t: tView } = useTranslation("components/players/list/view");
  const { t: tGame } = useTranslation("game/vocabulary");
  const tierCellClassFor = (index: number) => tierCellClass(tiers, index);
  return (
    <TableHeader {...(ghost ? OWN_ROW_GHOST_HEAD : {})}>
      <TableRow>
        <TableHead className="w-12 text-center!">#</TableHead>
        <TableHead>{tView("columns.player")}</TableHead>
        <TableHead className="hidden w-24 text-right! 2xl:table-cell">
          {tView("battles")}
        </TableHead>
        <TableHead className="hidden w-28 text-right! 2xl:table-cell">
          <HeadLabel
            label={t("read")}
            tip={t("read-hint")}
            className="ml-auto max-w-24"
          />
        </TableHead>
        <RankingColumnHead
          sortKey={MARKS_SORT_TOTAL}
          active={sort === MARKS_SORT_TOTAL}
          onSort={onSort}
          className="w-32"
        >
          {tGame("marks.3")}
        </RankingColumnHead>
        {tiers.map((tier, index) => (
          <RankingColumnHead
            key={tier}
            sortKey={marksSortForTier(tier)}
            active={sort === marksSortForTier(tier)}
            onSort={onSort}
            caretWhenIdle={false}
            // Wide enough for the longest numeral AND the caret the
            // active column grows: at `w-12` the ranked column truncated
            // its own heading, so "VI" read as "V" on exactly the column
            // the reader had just clicked.
            className={cn("w-14", tierCellClassFor(index))}
          >
            {toRoman(tier)}
          </RankingColumnHead>
        ))}
        <RatingHeads />
      </TableRow>
    </TableHeader>
  );
}

/**
 * One board row. The floating row is this row with the reader's own figures:
 * `rankLabel` replaces a place too deep for the column, `nameTrailing` sits
 * beside the name.
 */
export function MarksBoardRow({
  region,
  row: r,
  rank,
  tiers,
  highlight = false,
  rankLabel,
  nameTrailing,
}: {
  region: Region;
  row: MarksRow;
  rank: number | null;
  tiers: number[];
  highlight?: boolean;
  rankLabel?: React.ReactNode;
  nameTrailing?: React.ReactNode;
}) {
  const { num } = useFormat();
  const { t } = useTranslation("components/players/list/marks/board");
  const tierCellClassFor = (index: number) => tierCellClass(tiers, index);
  return (
    <TableRow data-own={highlight || undefined} className={cn(highlight && OWN_ROW_CLASS)}>
      <TableCell
        className={cn(
          "text-center tabular-nums",
          highlight ? "font-semibold text-brand-strong" : "text-muted-foreground",
        )}
      >
        {rankLabel ??
          (rank != null && rank <= 3 ? (
            <RankMedal rank={rank as 1 | 2 | 3} className="mx-auto" />
          ) : (
            (rank ?? "—")
          ))}
      </TableCell>
      <TableCell>
        <span className="flex w-full items-center gap-1.5">
          <PlayerName
            region={region}
            player={identityFromRow(r)}
            href={ROUTES.PLAYER(region, r.nickname)}
            trailing={nameTrailing}
          />
        </span>
      </TableCell>
      <TableCell className="hidden text-right text-muted-foreground tabular-nums 2xl:table-cell">
        {num(INT_FORMAT).format(r.battles)}
      </TableCell>
      <TableCell className="hidden text-right text-muted-foreground tabular-nums 2xl:table-cell">
        {num(INT_FORMAT).format(r.known)}
      </TableCell>
      <TableCell className="text-right font-semibold tabular-nums">
        {/* When this garage was read, which is what the counts are
            as of: the top of every column is re-read within the
            hour of a battle, a row further down only when somebody
            opens the profile. */}
        <Hint
          side="left"
          content={
            <Interpolate
              template={t("read-at")}
              values={{ when: <RelativeTime date={new Date(r.measured_at)} /> }}
            />
          }
        >
          <span>{num(INT_FORMAT).format(r.marks3)}</span>
        </Hint>
      </TableCell>
      {tiers.map((tier, index) => {
        const count = markCountAtTier(r.marks3_by_tier, tier);
        return (
          <TableCell
            key={tier}
            className={cn(
              "text-right tabular-nums",
              tierCellClassFor(index),
              count === 0 && "text-muted-foreground/40",
            )}
          >
            {/* A zero is a dash rather than a "0": the column counts
                an achievement, and a wall of zeroes across eleven
                tiers reads as missing data instead of as none. */}
            {count > 0 ? num(INT_FORMAT).format(count) : "—"}
          </TableCell>
        );
      })}
      <RatingCells row={r} />
    </TableRow>
  );
}
