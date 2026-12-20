"use client";

import type React from "react";
import { useFormat } from "@/hooks/use-format";
import { RankingColumnHead } from "@/components/ranking-column-head";
import { PlayerName } from "@/components/entity/player-name";
import { identityFromRow } from "@/components/entity/player-identity";
import { OWN_ROW_CLASS, OWN_ROW_GHOST_HEAD } from "@/components/own-row/style";
import { RankMedal } from "@/components/rank-medal";
import {
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ROUTES from "@/constants/routes";
import { cn } from "@/lib/utils";
import {
  modeWinrateColor,
  mrColor,
  RampageSort,
  RatedMode,
  RATING_COLOR_CLASS,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { useTranslation } from "@/hooks/use-translation";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

/** The board's table layout, shared with the reader's floating row. */
export const RAMPAGE_TABLE_CLASS = cn(
  // Same compact model as the WNX board so this reads as a sibling.
  "my-0! table-fixed",
  "[&_td]:min-w-0 [&_td]:py-2!",
  "[&_tbody_td:first-child]:pl-4! [&_tbody_td:last-child]:pr-4!",
  "[&_thead_th:first-child]:pl-4! [&_thead_th:last-child]:pr-4!",
);

// One Rampage board row. Shape matches the `/players/rampage`
// response (RampageSummary): the raw totals, from which the display derives
// win rate / survival / avg damage.
export type RampageRow = {
  account_id: number;
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  mr: number;
  battles: number;
  wins: number;
  survived: number;
  damage: number;
  frags: number;
  is_verified: boolean;
  is_supporter: boolean;
  twitch_login: string | null;
  tournament_wins: number;
  tournament_featured_wins: number;
  tournament_best_title: string | null;
};

/**
 * The board's header row. The floating row renders it too, as a ghost, so its
 * columns take the very widths the board's do.
 */
export function RampageBoardHead({
  sort,
  onSort,
  ghost = false,
}: {
  sort: RampageSort;
  onSort: (sort: RampageSort) => void;
  /** Render as the floating row's invisible layout header. */
  ghost?: boolean;
}) {
  const { t } = useTranslation("components/players/list/rampage/view");
  const { t: tOwn } = useTranslation("components/players/list/rampage/board");
  return (
    <TableHeader {...(ghost ? OWN_ROW_GHOST_HEAD : {})}>
      <TableRow>
        <TableHead className="w-12 text-center!">#</TableHead>
        <TableHead>{t("columns.player")}</TableHead>
        <RankingColumnHead
          sortKey={RampageSort.Battles}
          active={sort === RampageSort.Battles}
          onSort={onSort}
          className="w-24"
        >
          {t("columns.battles")}
        </RankingColumnHead>
        <RankingColumnHead
          sortKey={RampageSort.Survival}
          active={sort === RampageSort.Survival}
          onSort={onSort}
          className="hidden w-24 md:table-cell"
        >
          {t("columns.survival")}
        </RankingColumnHead>
        <RankingColumnHead
          sortKey={RampageSort.Damage}
          active={sort === RampageSort.Damage}
          onSort={onSort}
          className="hidden w-28 md:table-cell"
        >
          {t("columns.damage")}
        </RankingColumnHead>
        <RankingColumnHead
          sortKey={RampageSort.Winrate}
          active={sort === RampageSort.Winrate}
          onSort={onSort}
          className="hidden w-24 sm:table-cell"
        >
          {tOwn("wr")}</RankingColumnHead>
        <RankingColumnHead
          sortKey={RampageSort.Mr}
          active={sort === RampageSort.Mr}
          onSort={onSort}
          className="w-24"
        >
          {tOwn("mr")}</RankingColumnHead>
      </TableRow>
    </TableHeader>
  );
}

/**
 * One board row. The floating row is this row with the reader's own figures:
 * `rankLabel` replaces a place too deep for the column, `nameTrailing` sits
 * beside the name.
 */
export function RampageBoardRow({
  region,
  row: r,
  rank,
  highlight = false,
  rankLabel,
  nameTrailing,
}: {
  region: Region;
  row: RampageRow;
  rank: number | null;
  highlight?: boolean;
  rankLabel?: React.ReactNode;
  nameTrailing?: React.ReactNode;
}) {
  const { num } = useFormat();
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
            href={ROUTES.PLAYER_RAMPAGE(region, r.nickname)}
            trailing={nameTrailing}
          />
        </span>
      </TableCell>
      <TableCell className="text-right text-muted-foreground tabular-nums">
        {num(INT_FORMAT).format(r.battles)}
      </TableCell>
      <TableCell className="hidden text-right text-muted-foreground tabular-nums md:table-cell">
        {r.battles > 0 ? pct(r.survived / r.battles) : "—"}
      </TableCell>
      <TableCell className="hidden text-right text-muted-foreground tabular-nums md:table-cell">
        {r.battles > 0 ? num(INT_FORMAT).format(r.damage / r.battles) : "—"}
      </TableCell>
      <TableCell
        className={cn(
          "hidden text-right font-semibold tabular-nums sm:table-cell",
          r.battles > 0 &&
            // Against Rampage's own median (42.2%) rather than
            // 50%: its battles were multi-team, so only one team
            // of several won and the population cannot average
            // half. Read on the random ladder the whole board
            // paints red.
            RATING_COLOR_CLASS[
              modeWinrateColor(RatedMode.Rampage, r.wins / r.battles)
            ],
        )}
      >
        {r.battles > 0 ? pct(r.wins / r.battles) : "—"}
      </TableCell>
      <TableCell
        className={cn(
          "text-right font-semibold tabular-nums",
          RATING_COLOR_CLASS[mrColor(r.mr)],
        )}
      >
        {num(INT_FORMAT).format(r.mr)}
      </TableCell>
    </TableRow>
  );
}
