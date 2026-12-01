"use client";

import { useMemo, useState } from "react";
import Link from "@/components/link";
import { ClanName } from "@/components/entity/clan-name";
import { FilterSubject } from "@/components/filter-subject";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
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
import type { unicum } from "@/services/sdk";
import type { ClanRankBadge } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

export type CompetitiveClansData = Awaited<
  ReturnType<ReturnType<typeof unicum.region>["clans"]["tournaments"]>
>;

type ClanRow = CompetitiveClansData["clans"][number];

enum Column {
  Rank = "rank",
  Players = "players",
}

const ASCENDING_FIRST = new Set<string>([Column.Rank]);

const VALUE: Record<Column, (r: ClanRow) => number> = {
  [Column.Rank]: (r) => r.rank,
  [Column.Players]: (r) => r.players,
};

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

// Module scope, so the filter hook sees one reference for the page's life.
const searchClan = (r: ClanRow) => [r.tag, r.name, ...r.lineup.map((p) => p.nickname)];

/**
 * Clans ranked on their best seven rated players, each shown with the lineup
 * the rating is the mean of: a clan's figure says nothing until a reader can
 * see whose it is. Under a hundred rows on EU, so everything works in the
 * browser.
 */
export function CompetitiveClansBoard({
  region,
  data,
}: {
  region: Region;
  data: CompetitiveClansData;
}) {
  const { t } = useTranslation("components/clans/list/tournaments/view");
  const { num } = useFormat();
  const { clans } = data;

  const rangeCols = useMemo<RangeColumn<ClanRow>[]>(
    () => [
      { key: Column.Rank, label: t("rating"), value: (r) => r.rating },
      { key: Column.Players, label: t("players"), value: (r) => r.players },
    ],
    [t],
  );
  const { filtered, filters } = useLeaderboardFilter(clans, {
    searchFields: searchClan,
    rangeCols,
    initialRangeCol: Column.Players,
    syncUrl: true,
  });

  const [sort, setSort] = useState<SortState>(null);
  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const value = VALUE[sort.key as Column] ?? VALUE[Column.Rank];
    const mul = sort.direction === SortDirection.Asc ? 1 : -1;
    return [...filtered].sort((a, b) => mul * (value(a) - value(b)) || a.rank - b.rank);
  }, [filtered, sort]);

  const { paged, pager } = usePagination(sorted, PAGINATION.SIZE.LEADERBOARD);

  function toggle(key: string) {
    setSort((prev) => {
      const first = ASCENDING_FIRST.has(key) ? SortDirection.Asc : SortDirection.Desc;
      if (prev?.key !== key) return { key, direction: first };
      if (prev.direction === first)
        return {
          key,
          direction: first === SortDirection.Asc ? SortDirection.Desc : SortDirection.Asc,
        };
      return null;
    });
  }

  return (
    <Panel>
      <PanelHeader>
        <PanelTitle>{t("board", { count: num(INT_FORMAT).format(clans.length) })}</PanelTitle>
      </PanelHeader>
      <PanelContent className="p-0">
        {clans.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-muted-foreground">
            {data.published ? t("empty", { count: data.lineup_size }) : t("unpublished")}
          </div>
        ) : (
          <>
            <div className="border-b border-fd-border px-4 py-2.5">
              <LeaderboardFilterBar filters={filters} searchNoun={FilterSubject.Clans} />
            </div>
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
                      <TableHead className="w-14 text-center!">{t("rank")}</TableHead>
                      <TableHead>{t("clan")}</TableHead>
                      <SortableHead
                        col={Column.Rank}
                        state={sort}
                        onToggle={toggle}
                        align="end"
                        tooltip={t("rating-hint", { count: data.lineup_size })}
                      >
                        {t("rating")}
                      </SortableHead>
                      <TableHead className={styles.hiddenColumn}>
                        {t("lineup", { count: data.lineup_size })}
                      </TableHead>
                      <SortableHead
                        col={Column.Players}
                        state={sort}
                        onToggle={toggle}
                        align="end"
                        hideOnMobile
                        tooltip={t("players-hint", { count: data.lineup_size })}
                      >
                        {t("players")}
                      </SortableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paged.map((row) => (
                      <ClanRowView key={row.clan_id} region={region} row={row} />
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
        {row.rank <= 3 ? (
          <RankMedal rank={row.rank as 1 | 2 | 3} className="mx-auto" />
        ) : (
          int.format(row.rank)
        )}
      </TableCell>
      <TableCell>
        <ClanName
          region={region}
          showEmblem
          showName
          href={ROUTES.CLAN_TOURNAMENTS(region, row.tag)}
          clan={{
            tag: row.tag,
            name: row.name,
            color: row.color,
            emblem: row.emblem,
            // The SDK types the board enum as its own string union; it is the
            // same value `ClanRankBadge` holds.
            badges: row.badges as ClanRankBadge[] | undefined,
            tournamentWins: row.tournament_wins,
            tournamentFeaturedWins: row.tournament_featured_wins,
            tournamentBestTitle: row.tournament_best_title,
          }}
        />
      </TableCell>
      <TableCell className="text-right font-semibold tabular-nums">{int.format(row.rating)}</TableCell>
      <TableCell className={cn(styles.hiddenColumn, "max-w-xl")}>
        <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm">
          {row.lineup.map((p) => (
            <span key={p.account_id} className="whitespace-nowrap">
              <Link
                href={ROUTES.PLAYER_TOURNAMENTS(region, p.nickname)}
                className="hover:underline"
              >
                {p.nickname}
              </Link>
              <span className="ml-1 tabular-nums text-fd-muted-foreground">
                #{int.format(p.rank)}
              </span>
            </span>
          ))}
        </span>
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right tabular-nums")}>
        {int.format(row.players)}
      </TableCell>
    </TableRow>
  );
}
