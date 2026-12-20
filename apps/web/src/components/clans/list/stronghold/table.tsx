"use client";

import type React from "react";
import { useFormat } from "@/hooks/use-format";
import { ClanName } from "@/components/entity/clan-name";
import { clanIdentityFromRow } from "@/components/entity/clan-identity";
import { RosterBoostBadge } from "@/components/clans/roster-boost-badge";
import { LanguageFlags } from "@/components/language-flags";
import { RankMedal } from "@/components/rank-medal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TooltipProvider } from "@/components/ui/tooltip";
import { RankingColumnHead } from "@/components/ranking-column-head";
import ROUTES from "@/constants/routes";
import { cn } from "@/lib/utils";
import { OWN_ROW_CLASS, OWN_ROW_GHOST_HEAD } from "@/components/own-row/style";
import {
  CLAN_BOARD_BY_STRONGHOLD_TIER,
  RATING_COLOR_CLASS,
  StrongholdSort,
  TIER_SORT_OPTIONS,
  type StrongholdTier,
  strongholdRatingBattlesColor,
  strongholdRatingColor,
  strongholdWinrateColor,
  LanguageSource,
} from "@unicum.gg/shared";
import type { StrongholdLeaderboardEntry } from "@/services/clans/stronghold-leaderboard";
import type { Region } from "@unicum.gg/wargaming";
import { useTranslation } from "@/hooks/use-translation";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;
const PCT_FORMAT = {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
} as const;

/**
 * A board entry carrying the rank it holds in the server ranking, so the #
 * column keeps the clan's true standing once the filter bar narrows the rows.
 */
export type RankedStrongholdEntry = StrongholdLeaderboardEntry & {
  rank: number;
};

/** The stronghold leaderboard table itself: sortable headers plus one row per
 * clan. `rows` is already searched/ranged by the caller's filter bar, and the
 * empty state lives inside the body on purpose: a filter that matches nothing
 * would otherwise take the sort headers with it, leaving no way back to another
 * sort (each one is a different top 100, so the match set changes with it). */
export function StrongholdTable({
  region,
  tier,
  sort,
  onSort,
  rows,
  highlight = null,
}: {
  region: Region;
  tier: StrongholdTier;
  sort: StrongholdSort;
  onSort: (s: StrongholdSort) => void;
  rows: RankedStrongholdEntry[];
  /** The reader's clan, marked when it is on the board. */
  highlight?: number | null;
}) {
  const { t } = useTranslation("components/clans/list/stronghold/table");
  const hasElo = TIER_SORT_OPTIONS[tier].includes(StrongholdSort.Elo);
  return (
    <TooltipProvider delayDuration={150}>
      <Table className={STRONGHOLD_TABLE_CLASS}>
        <StrongholdHead tier={tier} sort={sort} onSort={onSort} />
        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={hasElo ? 8 : 7}
                className="px-4 py-12 text-center text-sm text-muted-foreground"
              >
                {t("no-clan-matches-the-current")}</TableCell>
            </TableRow>
          )}
          {rows.map((entry) => (
            <StrongholdRow
              key={entry.clanId}
              region={region}
              tier={tier}
              entry={entry}
              highlight={entry.clanId === highlight}
            />
          ))}
        </TableBody>
      </Table>
    </TooltipProvider>
  );
}

/** The board's table layout, shared with the reader's floating clan row. */
export const STRONGHOLD_TABLE_CLASS = cn(
  "my-0! table-fixed",
  "[&_td]:min-w-0 [&_td]:py-2!",
  "[&_tbody_td:first-child]:pl-4! [&_tbody_td:last-child]:pr-4!",
  "[&_thead_th:first-child]:pl-4! [&_thead_th:last-child]:pr-4!",
);

/**
 * The board's header row. The floating row renders it too, as a ghost, so its
 * columns take the very widths the board's do (the Elo column comes and goes
 * with the tier).
 */
export function StrongholdHead({
  tier,
  sort,
  onSort,
  ghost = false,
}: {
  tier: StrongholdTier;
  sort: StrongholdSort;
  onSort: (s: StrongholdSort) => void;
  /** Render as the floating row's invisible layout header. */
  ghost?: boolean;
}) {
  const { t } = useTranslation("components/clans/list/stronghold/table");
  const { t: tCol } = useTranslation("components/columns");
  const hasElo = TIER_SORT_OPTIONS[tier].includes(StrongholdSort.Elo);
  return (
    <TableHeader {...(ghost ? OWN_ROW_GHOST_HEAD : {})}>
      <TableRow>
        <TableHead className="w-12 text-center!">#</TableHead>
        <TableHead>{tCol("clan")}</TableHead>
        <TableHead className="w-24 text-center!">{tCol("members")}</TableHead>
        {hasElo && (
          <RankingColumnHead
            sortKey={StrongholdSort.Elo}
            active={sort === StrongholdSort.Elo}
            onSort={onSort}
            className="w-24"
          >
            {t("elo")}</RankingColumnHead>
        )}
        <RankingColumnHead
          sortKey={StrongholdSort.Battles}
          active={sort === StrongholdSort.Battles}
          onSort={onSort}
          className="w-24"
        >
          {t("battles")}</RankingColumnHead>
        <RankingColumnHead
          sortKey={StrongholdSort.Winrate}
          active={sort === StrongholdSort.Winrate}
          onSort={onSort}
          className="w-28"
        >
          {t("wr")}</RankingColumnHead>
        <RankingColumnHead
          sortKey={StrongholdSort.Rating}
          active={sort === StrongholdSort.Rating}
          onSort={onSort}
          className="w-24"
        >
          {t("sr")}</RankingColumnHead>
        <RankingColumnHead
          sortKey={StrongholdSort.RatingBattles}
          active={sort === StrongholdSort.RatingBattles}
          onSort={onSort}
          className="w-24"
        >
          {t("srb")}</RankingColumnHead>
      </TableRow>
    </TableHeader>
  );
}

/**
 * One board row. The floating row is this row with the reader's clan's
 * figures: `rankLabel` replaces a place too deep for the column, and
 * `nameTrailing` takes the language flags' place beside the name.
 */
export function StrongholdRow({
  region,
  tier,
  entry,
  highlight = false,
  rankLabel,
  nameTrailing,
}: {
  region: Region;
  tier: StrongholdTier;
  entry: RankedStrongholdEntry;
  highlight?: boolean;
  rankLabel?: React.ReactNode;
  nameTrailing?: React.ReactNode;
}) {
  const { num } = useFormat();
  const hasElo = TIER_SORT_OPTIONS[tier].includes(StrongholdSort.Elo);
  const winrate =
    entry.battles > 0 ? entry.wins / entry.battles : null;
  return (
    <TableRow data-own={highlight || undefined} className={cn(highlight && OWN_ROW_CLASS)}>
      <TableCell
        className={cn(
          "text-center tabular-nums",
          highlight ? "font-semibold text-brand-strong" : "text-muted-foreground",
        )}
      >
        {rankLabel ??
          (entry.rank <= 3 ? (
            <RankMedal rank={entry.rank as 1 | 2 | 3} className="mx-auto" />
          ) : (
            entry.rank
          ))}
      </TableCell>
      <TableCell>
        <ClanName
          region={region}
          clan={clanIdentityFromRow(entry)}
          href={ROUTES.CLAN_STRONGHOLD(region, entry.tag, tier)}
          showEmblem
          showName
          // The board this table IS, so a row does not repeat its own
          // placing on every line.
          omitBoard={CLAN_BOARD_BY_STRONGHOLD_TIER[tier]}
          size={14}
          trailing={
            <>
              <RosterBoostBadge boostRatio={entry.boostRatio} />
              {nameTrailing}
              {!nameTrailing && entry.languages.length > 0 && (
                <span className="ml-auto hidden h-4 shrink-0 sm:inline-flex">
                  <LanguageFlags
                    languages={entry.languages}
                    source={LanguageSource.Declared}
                    size="s"
                    region={region}
                    link={false}
                  />
                </span>
              )}
            </>
          }
        />
      </TableCell>
      <TableCell className="text-center text-muted-foreground tabular-nums">
        {num(INT_FORMAT).format(entry.membersCount)}
      </TableCell>
      {hasElo && (
        <TableCell className="text-right font-semibold tabular-nums">
          {entry.elo !== null ? num(INT_FORMAT).format(entry.elo) : "—"}
        </TableCell>
      )}
      <TableCell className="text-right font-semibold tabular-nums">
        {num(INT_FORMAT).format(entry.battles)}
      </TableCell>
      <TableCell
        className={cn(
          "text-right font-semibold tabular-nums",
          winrate !== null &&
            RATING_COLOR_CLASS[
              strongholdWinrateColor(winrate)
            ],
        )}
      >
        {winrate !== null ? num(PCT_FORMAT).format(winrate) : "—"}
      </TableCell>
      <TableCell
        className={cn(
          "text-right font-bold tabular-nums",
          entry.sr !== null &&
            RATING_COLOR_CLASS[
              strongholdRatingColor(entry.sr)
            ],
        )}
      >
        {entry.sr !== null ? num(INT_FORMAT).format(entry.sr) : "—"}
      </TableCell>
      <TableCell
        className={cn(
          "text-right font-bold tabular-nums",
          entry.srb !== null &&
            RATING_COLOR_CLASS[
              strongholdRatingBattlesColor(entry.srb)
            ],
        )}
      >
        {entry.srb !== null ? num(INT_FORMAT).format(entry.srb) : "—"}
      </TableCell>
    </TableRow>
  );
}
