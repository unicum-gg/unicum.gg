"use client";

import { useMemo, useState } from "react";
import Link from "@/components/link";
import { identityFromRow } from "@/components/entity/player-identity";
import { PlayerName } from "@/components/entity/player-name";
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
import { RatingReliabilityCells } from "@/components/tournaments/rating-reliability";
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
import type { Region } from "@unicum.gg/wargaming";

export type CompetitivePlayersData = Awaited<
  ReturnType<ReturnType<typeof unicum.region>["players"]["tournaments"]>
>;

type PlayerRow = CompetitivePlayersData["players"][number];

enum Column {
  Rank = "rank",
  Peak = "peak",
  Matches = "matches",
  WinRate = "win-rate",
  LastMatch = "last-match",
}

const ASCENDING_FIRST = new Set<string>([Column.Rank]);

const winRate = (r: PlayerRow) => (r.matches > 0 ? r.wins / r.matches : 0);

const VALUE: Record<Column, (r: PlayerRow) => number> = {
  [Column.Rank]: (r) => r.rank,
  [Column.Peak]: (r) => r.peak,
  [Column.Matches]: (r) => r.matches,
  [Column.WinRate]: winRate,
  [Column.LastMatch]: (r) => Date.parse(r.last_match_at),
};

const INT_FORMAT = { maximumFractionDigits: 0 } as const;
const PCT_FORMAT = { style: "percent", maximumFractionDigits: 0 } as const;

// Module scope, so the filter hook sees one reference for the page's life.
const searchPlayer = (r: PlayerRow) => [r.nickname, r.clan_tag, r.last_team_title];

/**
 * The competitive rating board, whole: about a thousand rows on EU, so the
 * sort, the filters and the pager all work in the browser over one response.
 * The rating is the board's own order, so its column sorts by rank.
 */
export function CompetitivePlayersBoard({
  region,
  data,
}: {
  region: Region;
  data: CompetitivePlayersData;
}) {
  const { t } = useTranslation("components/players/list/tournaments/view");
  const { num } = useFormat();
  const { players } = data;

  const rangeCols = useMemo<RangeColumn<PlayerRow>[]>(
    () => [
      { key: Column.Rank, label: t("rating"), value: (r) => r.rating },
      { key: Column.Matches, label: t("matches"), value: (r) => r.matches },
      { key: Column.WinRate, label: t("win-rate"), value: (r) => Math.round(winRate(r) * 100) },
      { key: Column.Peak, label: t("peak"), value: (r) => r.peak },
    ],
    [t],
  );
  const { filtered, filters } = useLeaderboardFilter(players, {
    searchFields: searchPlayer,
    rangeCols,
    initialRangeCol: Column.Matches,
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
        <PanelTitle>{t("board", { count: num(INT_FORMAT).format(players.length) })}</PanelTitle>
      </PanelHeader>
      <PanelContent className="p-0">
        {players.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-muted-foreground">
            {data.published ? t("empty") : t("unpublished")}
          </div>
        ) : (
          <>
            <div className="border-b border-fd-border px-4 py-2.5">
              <LeaderboardFilterBar filters={filters} searchNoun={FilterSubject.Players} />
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
                      <TableHead>{t("player")}</TableHead>
                      <SortableHead col={Column.Rank} state={sort} onToggle={toggle} align="end" tooltip={t("rating-hint")}>
                        {t("rating")}
                      </SortableHead>
                      <TableHead className="text-center!">{t("reliability")}</TableHead>
                      <SortableHead col={Column.Peak} state={sort} onToggle={toggle} align="end" hideOnMobile tooltip={t("peak-hint")}>
                        {t("peak")}
                      </SortableHead>
                      <SortableHead col={Column.Matches} state={sort} onToggle={toggle} align="end" hideOnMobile>
                        {t("matches")}
                      </SortableHead>
                      <SortableHead col={Column.WinRate} state={sort} onToggle={toggle} align="end" hideOnMobile>
                        {t("win-rate")}
                      </SortableHead>
                      <TableHead className={styles.hiddenColumn}>{t("last-team")}</TableHead>
                      <SortableHead col={Column.LastMatch} state={sort} onToggle={toggle} align="end" hideOnMobile>
                        {t("last-match")}
                      </SortableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paged.map((row) => (
                      <PlayerRowView key={row.account_id} region={region} row={row} />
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

function PlayerRowView({ region, row }: { region: Region; row: PlayerRow }) {
  const { num, date } = useFormat();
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
        <PlayerName
          region={region}
          player={identityFromRow(row)}
          href={ROUTES.PLAYER_TOURNAMENTS(region, row.nickname)}
        />
      </TableCell>
      <TableCell className="text-right font-semibold tabular-nums">{int.format(row.rating)}</TableCell>
      <TableCell className="text-center">
        <RatingReliabilityCells matches={row.matches} />
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right tabular-nums text-muted-foreground")}>
        {int.format(row.peak)}
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right tabular-nums")}>
        {int.format(row.matches)}
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right tabular-nums")}>
        {num(PCT_FORMAT).format(winRate(row))}
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "max-w-56 truncate")}>
        <Link href={ROUTES.TOURNAMENT(region, row.last_tournament_id)} className="hover:underline">
          {row.last_team_title}
        </Link>
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right tabular-nums text-muted-foreground")}>
        {date("d MMM yyyy").format(new Date(row.last_match_at))}
      </TableCell>
    </TableRow>
  );
}
