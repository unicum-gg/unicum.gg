"use client";

import { useOwnRowInView } from "@/components/own-row/in-view";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { FilterSubject } from "@/components/filter-subject";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import { OnslaughtSeasonSelect } from "@/components/players/list/onslaught/season-select";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelTitle,
} from "@/components/panel";
import {
  ONSLAUGHT_CLANS_TABLE_CLASS,
  OnslaughtClanRowView,
  type ClanRow,
} from "@/components/clans/list/onslaught/row";
import {
  OnslaughtClanOwnRow,
  useOnslaughtClanPosition,
} from "@/components/clans/list/onslaught/own-row";
import { goToBoardPage, jumpToOwnRow } from "@/components/own-row/jump";
import { TablePager, usePagination } from "@/components/table-pager";
import {
  SortableHead,
  SortDirection,
  type SortState,
} from "@/components/tanks/sortable-head";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import PAGINATION from "@/constants/pagination";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import {
  type RangeColumn,
  useLeaderboardFilter,
} from "@/hooks/use-leaderboard-filter";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { unicum } from "@/services/sdk";
import { OnslaughtRank, onslaughtRankIcon } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

export type OnslaughtClansData = Awaited<
  ReturnType<ReturnType<typeof unicum.region>["clans"]["onslaught"]>
>;


enum Column {
  Place = "place",
  Ranked = "ranked",
  Legends = "legends",
  Champions = "champions",
  AvgRating = "avg-rating",
  Battles = "battles",
  BestRank = "best-rank",
}

// Every column but the place reads best as "most first"; the best rank and the
// place read best as "lowest first".
const ASCENDING_FIRST = new Set<string>([Column.Place, Column.BestRank]);

const VALUE: Record<Column, (r: ClanRow) => number> = {
  [Column.Place]: (r) => r.place,
  [Column.Ranked]: (r) => r.ranked,
  [Column.Legends]: (r) => r.legends,
  [Column.Champions]: (r) => r.champions,
  [Column.AvgRating]: (r) => r.avg_rating,
  [Column.Battles]: (r) => r.battles,
  [Column.BestRank]: (r) => r.best_rank,
};

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

// Module scope, so the filter hook sees one reference for the page's life.
const searchClan = (r: ClanRow) => [r.tag, r.name, r.best_nickname];

/**
 * The Onslaught board read by clan, owning its season like the player board's
 * `OnslaughtBoardLive`: the page renders the newest season statically, and a
 * past one named by `?season=` is fetched here, since a static page never sees
 * the query. Every clan arrives at once (under a thousand rows on EU), so the
 * sort and the pager work over the whole board in the browser.
 */
export function OnslaughtClansBoard({
  region,
  initial,
}: {
  region: Region;
  initial: OnslaughtClansData;
}) {
  const { t } = useTranslation("components/clans/list/onslaught/view");
  const { t: tGame } = useTranslation("game/vocabulary");
  const { num } = useFormat();
  const params = useSearchParams();
  const seasonParam = params.get("season");
  const isPast = Boolean(seasonParam && seasonParam !== initial.season?.eventId);

  const [settled, setSettled] = useState<{
    id: string;
    data: OnslaughtClansData | null;
  } | null>(null);

  useEffect(() => {
    if (!isPast || !seasonParam) return;
    let cancelled = false;
    unicum
      .region(region)
      .clans.onslaught(seasonParam)
      .then((res) => {
        if (!cancelled) setSettled({ id: seasonParam, data: res });
      })
      .catch(() => {
        if (!cancelled) setSettled({ id: seasonParam, data: null });
      });
    return () => {
      cancelled = true;
    };
  }, [isPast, seasonParam, region]);

  const resolved = isPast && settled?.id === seasonParam ? settled : null;
  const data = resolved?.data ?? initial;
  const pending = isPast && settled?.id !== seasonParam;
  const { season, clans, totals } = data;

  const legend = tGame(`onslaught-tiers.${OnslaughtRank.Legend}`);
  const champion = tGame(`onslaught-tiers.${OnslaughtRank.Champion}`);
  // The columns a range can narrow on, the table's own figures. Memoized, as
  // the filter hook keys its result on them.
  const rangeCols = useMemo<RangeColumn<ClanRow>[]>(
    () => [
      { key: Column.Ranked, label: t("ranked"), value: (r) => r.ranked },
      { key: Column.Legends, label: legend, value: (r) => r.legends },
      { key: Column.Champions, label: champion, value: (r) => r.champions },
      { key: Column.AvgRating, label: t("avg-rating"), value: (r) => r.avg_rating },
      { key: Column.Battles, label: t("battles"), value: (r) => r.battles },
    ],
    [t, legend, champion],
  );
  const { filtered, filters } = useLeaderboardFilter(clans, {
    searchFields: searchClan,
    rangeCols,
    initialRangeCol: Column.Ranked,
    syncUrl: true,
  });

  const [sort, setSort] = useState<SortState>(null);
  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const value = VALUE[sort.key as Column] ?? VALUE[Column.Place];
    const mul = sort.direction === SortDirection.Asc ? 1 : -1;
    // The place breaks every tie, so a column with duplicates keeps the
    // board's own order underneath it.
    return [...filtered].sort(
      (a, b) => mul * (value(a) - value(b)) || a.place - b.place,
    );
  }, [filtered, sort]);

  const { paged, pager } = usePagination(sorted, PAGINATION.SIZE.LEADERBOARD);

  // The reader's clan in the season on screen. Every clan of the season is in
  // the browser, so its place always names a page once the board is back in
  // its own order with nothing narrowing it.
  const tableRef = useRef<HTMLTableElement>(null);
  const position = useOnslaughtClanPosition(region, season?.eventId ?? null);
  const own = position?.clan?.clan_id ?? null;
  const onPage = own != null && paged.some((r) => r.clan_id === own);
  // Shown until the reader's row is on screen, not merely on the page: a row
  // further down the page is still one the reader cannot see.
  const ownInView = useOwnRowInView(onPage, pager.firstShown);
  const ownRank = position?.rank ?? null;
  const jump =
    ownRank != null && ownRank <= clans.length
      ? () =>
          jumpToOwnRow(
            () => goToBoardPage(pager, ownRank),
            () => {
              setSort(null);
              filters.clear?.();
            },
          )
      : undefined;

  function toggle(key: string) {
    setSort((prev) => {
      const first = ASCENDING_FIRST.has(key)
        ? SortDirection.Asc
        : SortDirection.Desc;
      if (prev?.key !== key) return { key, direction: first };
      // A second click flips, a third returns to the board's own order.
      if (prev.direction === first)
        return {
          key,
          direction:
            first === SortDirection.Asc ? SortDirection.Desc : SortDirection.Asc,
        };
      return null;
    });
  }

  const ordinal = season?.seasonOrdinal ?? null;
  const assetsRef = season?.assetsRef ?? null;
  const rankIcon = (rank: OnslaughtRank) => (
    <Image
      src={onslaughtRankIcon(rank, ordinal, assetsRef, 40)}
      alt=""
      width={16}
      height={16}
      className="h-4 w-4"
    />
  );

  return (
    <Panel className={cn("transition-opacity", pending && "opacity-60")}>
      <PanelHeader className="flex flex-wrap items-center justify-between gap-3">
        <PanelTitle>
          {t("board", { count: num(INT_FORMAT).format(clans.length) })}
        </PanelTitle>
        <OnslaughtSeasonSelect
          seasons={data.seasons}
          current={season?.eventId ?? null}
          region={region}
          path={ROUTES.CLANS_ONSLAUGHT(region)}
        />
      </PanelHeader>
      <PanelContent className="p-0">
        {clans.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-fd-border px-4 py-2.5">
            <LeaderboardFilterBar
              filters={filters}
              searchNoun={FilterSubject.Clans}
            />
            <span className="text-xs text-fd-muted-foreground">
              {t("coverage", {
                inClan: num(INT_FORMAT).format(totals.in_clan),
                ranked: num(INT_FORMAT).format(totals.ranked),
              })}
            </span>
          </div>
        ) : null}
        {clans.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-muted-foreground">
            {pending ? null : season ? t("empty") : t("no-season")}
          </div>
        ) : (
          <>
            {sorted.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                {t("no-match")}
              </div>
            ) : (
            <div className="overflow-x-auto">
              <Table
                ref={tableRef}
                className={ONSLAUGHT_CLANS_TABLE_CLASS}
              >
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14 text-center!">{t("place")}</TableHead>
                    <TableHead>{t("clan")}</TableHead>
                    <SortableHead
                      col={Column.Ranked}
                      state={sort}
                      onToggle={toggle}
                      align="end"
                      tooltip={t("ranked-hint", { legend, champion })}
                    >
                      {t("ranked")}
                    </SortableHead>
                    <SortableHead
                      col={Column.Legends}
                      state={sort}
                      onToggle={toggle}
                      align="end"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {rankIcon(OnslaughtRank.Legend)}
                        {legend}
                      </span>
                    </SortableHead>
                    <SortableHead
                      col={Column.Champions}
                      state={sort}
                      onToggle={toggle}
                      align="end"
                      hideOnMobile
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {rankIcon(OnslaughtRank.Champion)}
                        {champion}
                      </span>
                    </SortableHead>
                    <SortableHead
                      col={Column.AvgRating}
                      state={sort}
                      onToggle={toggle}
                      align="end"
                      hideOnMobile
                      tooltip={t("avg-rating-hint")}
                    >
                      {t("avg-rating")}
                    </SortableHead>
                    <SortableHead
                      col={Column.Battles}
                      state={sort}
                      onToggle={toggle}
                      align="end"
                      hideOnMobile
                    >
                      {t("battles")}
                    </SortableHead>
                    <SortableHead
                      col={Column.BestRank}
                      state={sort}
                      onToggle={toggle}
                      align="end"
                      hideOnMobile
                    >
                      {t("best-player")}
                    </SortableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.map((row) => (
                    <OnslaughtClanRowView
                      key={row.tag}
                      region={region}
                      row={row}
                      highlight={row.clan_id != null && row.clan_id === own}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
            )}
            {position && !ownInView && (
              <OnslaughtClanOwnRow
                region={region}
                position={position}
                alignTo={tableRef}
                onJump={jump}
              />
            )}
            {pager.total > 0 && <TablePager pager={pager} />}
          </>
        )}
      </PanelContent>
    </Panel>
  );
}
