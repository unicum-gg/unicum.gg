"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import Link from "@/components/link";
import { ClanName } from "@/components/entity/clan-name";
import { FilterSubject } from "@/components/filter-subject";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import { OnslaughtSeasonSelect } from "@/components/players/list/onslaught/season-select";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelTitle,
} from "@/components/panel";
import { RankMedal } from "@/components/rank-medal";
import { TablePager, usePagination } from "@/components/table-pager";
import {
  SortableHead,
  SortDirection,
  type SortState,
} from "@/components/tanks/sortable-head";
import {
  Table,
  TableBody,
  TableCell,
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
import { styles } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { unicum } from "@/services/sdk";
import {
  type ClanRankBadge,
  OnslaughtRank,
  onslaughtRankIcon,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

export type OnslaughtClansData = Awaited<
  ReturnType<ReturnType<typeof unicum.region>["clans"]["onslaught"]>
>;

type ClanRow = OnslaughtClansData["clans"][number];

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
                className={cn(
                  "my-0! [&_td]:py-2! [&_th]:whitespace-nowrap",
                  "[&_tbody_td:first-child]:pl-4! [&_tbody_td:last-child]:pr-4!",
                  "[&_thead_th:first-child]:pl-4! [&_thead_th:last-child>button]:pr-4!",
                )}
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
                    <ClanRowView key={row.tag} region={region} row={row} />
                  ))}
                </TableBody>
              </Table>
            </div>
            )}
            {pager.total > 0 && <TablePager pager={pager} />}
          </>
        )}
      </PanelContent>
    </Panel>
  );
}

function ClanRowView({ region, row }: { region: Region; row: ClanRow }) {
  const { num } = useFormat();
  const int = num(INT_FORMAT);
  return (
    <TableRow>
      <TableCell className="text-center tabular-nums text-muted-foreground">
        {row.place <= 3 ? (
          <RankMedal rank={row.place as 1 | 2 | 3} className="mx-auto" />
        ) : (
          row.place
        )}
      </TableCell>
      <TableCell>
        <ClanName
          region={region}
          showEmblem
          showName
          // A tag we cannot tie to a clan we track still renders, unlinked: a
          // link to it would land on whichever clan holds the tag today.
          link={row.clan_id != null}
          // Straight to its Onslaught record, as the Maneuvers clan board does.
          href={ROUTES.CLAN_ONSLAUGHT(region, row.tag)}
          clan={{
            tag: row.tag,
            name: row.name,
            color: row.color,
            emblem: row.emblem,
            // The SDK types the board enum as its own string union; it is the
            // same value `ClanRankBadge` holds, so the cast only reconciles the
            // nominal enum, not the data.
            badges: row.badges as ClanRankBadge[] | undefined,
            tournamentWins: row.tournament_wins,
            tournamentFeaturedWins: row.tournament_featured_wins,
            tournamentBestTitle: row.tournament_best_title,
          }}
        />
      </TableCell>
      <TableCell className="text-right font-semibold tabular-nums">
        {int.format(row.ranked)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {int.format(row.legends)}
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right tabular-nums")}>
        {int.format(row.champions)}
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right tabular-nums")}>
        {int.format(row.avg_rating)}
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right tabular-nums")}>
        {int.format(row.battles)}
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right")}>
        <Link
          href={ROUTES.PLAYER_ONSLAUGHT(region, row.best_nickname)}
          className="hover:underline"
        >
          {row.best_nickname}
        </Link>
        <span className="ml-1.5 tabular-nums text-fd-muted-foreground">
          #{int.format(row.best_rank)}
        </span>
      </TableCell>
    </TableRow>
  );
}
