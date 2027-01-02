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
import { RatingCells, RatingHeads } from "@/components/players/list/marks/row";
import { useTranslation } from "@/hooks/use-translation";
import {
  TANKS_BOARD_SORT_TOTAL,
  tankCountAtTier,
  tanksBoardSortForTier,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { tierColumnClass } from "@/components/players/list/tier-columns";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

/** The board's table layout, shared with the reader's floating row. */
export const TANKS_TABLE_CLASS = cn(
  "my-0! table-fixed",
  "[&_td]:min-w-0 [&_td]:py-2!",
  "[&_tbody_td:first-child]:pl-4!",
  "[&_thead_th:first-child]:pl-4!",
);

/** One row of the tanks board, as `/players/tanks` answers it. */
export type TanksRow = {
  account_id: number;
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  battles: number;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  pr: number | null;
  wtr: number | null;
  wn7_30d: number | null;
  wn8_30d: number | null;
  wnx_30d: number | null;
  battles_30d: number | null;
  tanks: number;
  tanks_by_tier: number[];
  garage: number | null;
  garage_verified_at: string | null;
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

/**
 * The board's header row. The floating row renders it too, as a ghost, so its
 * columns take the very widths the board's do.
 */
export function TanksBoardHead({
  tiers,
  sort,
  onSort,
  ghost = false,
}: {
  tiers: number[];
  sort: string;
  onSort: (sort: string) => void;
  ghost?: boolean;
}) {
  const { t } = useTranslation("components/players/list/tanks/board");
  const { t: tView } = useTranslation("components/players/list/view");
  return (
    <TableHeader {...(ghost ? OWN_ROW_GHOST_HEAD : {})}>
      <TableRow>
        <TableHead className="w-12 text-center!">#</TableHead>
        <TableHead>{tView("columns.player")}</TableHead>
        <TableHead className="hidden w-24 text-right! 2xl:table-cell">
          {tView("battles")}
        </TableHead>
        <TableHead className="hidden w-24 text-right! lg:table-cell">
          <HeadLabel
            label={t("garage")}
            tip={t("garage-hint")}
            className="ml-auto max-w-20"
          />
        </TableHead>
        <RankingColumnHead
          sortKey={TANKS_BOARD_SORT_TOTAL}
          active={sort === TANKS_BOARD_SORT_TOTAL}
          onSort={onSort}
          className="w-28"
        >
          <HeadLabel label={t("played")} tip={t("played-hint")} />
        </RankingColumnHead>
        {tiers.map((tier, index) => (
          <RankingColumnHead
            key={tier}
            sortKey={tanksBoardSortForTier(tier)}
            active={sort === tanksBoardSortForTier(tier)}
            onSort={onSort}
            caretWhenIdle={false}
            // Wide enough for the longest numeral and the active caret, as on
            // the marks board.
            className={cn(
              "w-14",
              tierColumnClass(tiers.length, index, sort === tanksBoardSortForTier(tier)),
            )}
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
export function TanksBoardRow({
  region,
  row: r,
  rank,
  tiers,
  sort,
  highlight = false,
  rankLabel,
  nameTrailing,
}: {
  region: Region;
  row: TanksRow;
  rank: number | null;
  tiers: number[];
  /** The board's sort, so the tier it ranks on stays visible on a phone. */
  sort: string;
  highlight?: boolean;
  rankLabel?: React.ReactNode;
  nameTrailing?: React.ReactNode;
}) {
  const { num } = useFormat();
  const { t } = useTranslation("components/players/list/tanks/board");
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
      <TableCell className="hidden text-right tabular-nums lg:table-cell">
        {r.garage == null ? (
          <span className="text-muted-foreground/40">—</span>
        ) : (
          <Hint
            side="left"
            content={
              <Interpolate
                template={t("garage-at")}
                values={{
                  when: r.garage_verified_at ? (
                    <RelativeTime date={new Date(r.garage_verified_at)} />
                  ) : (
                    "—"
                  ),
                }}
              />
            }
          >
            <span>{num(INT_FORMAT).format(r.garage)}</span>
          </Hint>
        )}
      </TableCell>
      <TableCell className="text-right font-semibold tabular-nums">
        <Hint
          side="left"
          content={
            <Interpolate
              template={t("read-at")}
              values={{ when: <RelativeTime date={new Date(r.measured_at)} /> }}
            />
          }
        >
          <span>{num(INT_FORMAT).format(r.tanks)}</span>
        </Hint>
      </TableCell>
      {tiers.map((tier, index) => {
        const count = tankCountAtTier(r.tanks_by_tier, tier);
        return (
          <TableCell
            key={tier}
            className={cn(
              "text-right tabular-nums",
              tierColumnClass(tiers.length, index, sort === tanksBoardSortForTier(tier)),
              count === 0 && "text-muted-foreground/40",
            )}
          >
            {count > 0 ? num(INT_FORMAT).format(count) : "—"}
          </TableCell>
        );
      })}
      <RatingCells row={r} />
    </TableRow>
  );
}
