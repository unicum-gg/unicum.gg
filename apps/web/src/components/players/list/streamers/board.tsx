"use client";

import { useCallback, useMemo, useState } from "react";
import { SealCheckIcon, TwitchLogoIcon } from "@phosphor-icons/react";
import { FilterSubject } from "@/components/filter-subject";
import { PlayerName } from "@/components/entity/player-name";
import { identityFromRow } from "@/components/entity/player-identity";
import { Hint } from "@/components/hint";
import { RankMedal } from "@/components/rank-medal";
import { RatingCells } from "@/components/players/list/marks/row";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import { TablePager, usePagination } from "@/components/table-pager";
import { SortableHead, SortDirection, type SortState } from "@/components/tanks/sortable-head";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import PAGINATION from "@/constants/pagination";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { type RangeColumn, useLeaderboardFilter } from "@/hooks/use-leaderboard-filter";
import { useRatingMetric } from "@/hooks/use-rating-metric";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import {
  DEFAULT_STREAMERS_SORT,
  nextStreamersSort,
  sortStreamers,
  type StreamersSort,
  StreamersSortDirection,
  StreamersSortKey,
} from "@/components/players/list/streamers/sort";
import { RATING_METRIC_LABEL, RATING_METRICS, WN_RATING_METRICS } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

/** One row of the streamers board, as `/players/streamers` answers it. */
export type StreamersRow = {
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
  last_battle_at: string | null;
  twitch_login: string;
  twitch_verified: boolean;
  followers: number | null;
  hours_7d: number;
  avg_viewers_7d: number | null;
  peak_viewers_7d: number | null;
  is_verified?: boolean;
  is_supporter?: boolean;
  tournament_wins?: number;
  tournament_featured_wins?: number;
  tournament_best_title?: string | null;
  onslaught_best_tier?: string | null;
  onslaught_best_rank?: number | null;
  onslaught_seasons?: number;
};

function headState(sort: StreamersSort): SortState {
  return {
    key: sort.key,
    direction: sort.direction === StreamersSortDirection.Asc ? SortDirection.Asc : SortDirection.Desc,
  };
}

/**
 * Every streamer of the region, sorted in the browser.
 *
 * The whole list arrives at once (a couple of hundred rows at most), so a
 * heading click reorders what is loaded rather than asking the endpoint again,
 * unlike the boards whose columns rank different populations. The rating
 * columns follow the navbar like everywhere else: all metrics are rendered
 * and CSS shows one, and the sort reads the same pick.
 */
export function StreamersBoard({ region, rows }: { region: Region; rows: StreamersRow[] }) {
  const { t } = useTranslation("components/players/list/streamers/board");
  const { t: tView } = useTranslation("components/players/list/view");
  const { t: tRecent } = useTranslation("components/players/list/recent-rating");
  const { num } = useFormat();
  const { metric } = useRatingMetric();
  const [sort, setSort] = useState<StreamersSort>(DEFAULT_STREAMERS_SORT);

  const sorted = useMemo(() => sortStreamers(rows, sort, metric), [rows, sort, metric]);
  const searchFields = useCallback(
    (r: StreamersRow) => [r.nickname, r.clan_tag, r.twitch_login],
    [],
  );
  const rangeCols = useMemo<RangeColumn<StreamersRow>[]>(
    () => [
      { key: "followers", label: t("followers"), value: (r) => r.followers },
      { key: "hours", label: t("hours"), value: (r) => r.hours_7d },
      { key: "avg-viewers", label: t("avg-viewers"), value: (r) => r.avg_viewers_7d },
      { key: "battles", label: tView("battles"), value: (r) => r.battles },
    ],
    [t, tView],
  );
  const { filtered, filters } = useLeaderboardFilter(sorted, {
    searchFields,
    rangeCols,
    initialRangeCol: "followers",
    syncUrl: true,
  });
  const { paged, pager } = usePagination(filtered, PAGINATION.SIZE.LEADERBOARD);
  const toggle = (key: string) => setSort((s) => nextStreamersSort(s, key as StreamersSortKey));
  const state = headState(sort);

  if (rows.length === 0) {
    return <div className="px-4 py-12 text-center text-sm text-muted-foreground">{t("empty")}</div>;
  }

  return (
    <>
      <div className="border-b border-fd-border px-4 py-2.5">
        <LeaderboardFilterBar filters={filters} searchNoun={FilterSubject.Players} />
      </div>
      {filtered.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-muted-foreground">{t("no-match")}</div>
      ) : (
        <Table className="my-0! table-fixed [&_td]:min-w-0 [&_td]:py-2! [&_tbody_td:first-child]:pl-4! [&_thead_th:first-child]:pl-4!">
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center!">#</TableHead>
              <TableHead>{tView("columns.player")}</TableHead>
              <TableHead className="hidden w-44 md:table-cell">{t("channel")}</TableHead>
              <SortableHead col={StreamersSortKey.Followers} state={state} onToggle={toggle} align="end" headClassName="w-28">
                {t("followers")}
              </SortableHead>
              <SortableHead col={StreamersSortKey.Hours} state={state} onToggle={toggle} align="end" headClassName="hidden w-24 lg:table-cell" tooltip={t("hours-hint")}>
                {t("hours")}
              </SortableHead>
              <SortableHead col={StreamersSortKey.AvgViewers} state={state} onToggle={toggle} align="end" headClassName="hidden w-28 lg:table-cell" tooltip={t("avg-viewers-hint")}>
                {t("avg-viewers")}
              </SortableHead>
              <SortableHead col={StreamersSortKey.PeakViewers} state={state} onToggle={toggle} align="end" headClassName="hidden w-24 xl:table-cell" tooltip={t("peak-viewers-hint")}>
                {t("peak-viewers")}
              </SortableHead>
              <SortableHead col={StreamersSortKey.Battles} state={state} onToggle={toggle} align="end" hideOnMobile headClassName="w-24">
                {tView("battles")}
              </SortableHead>
              {RATING_METRICS.map((m) => (
                <SortableHead key={m} col={StreamersSortKey.Rating} state={state} onToggle={toggle} align="end" ratingCol={m} headClassName="w-20">
                  {tView(m)}
                </SortableHead>
              ))}
              {WN_RATING_METRICS.map((m) => (
                <SortableHead key={m} col={StreamersSortKey.Rating30d} state={state} onToggle={toggle} align="end" ratingWnCol={m} hideOnMobile headClassName="w-24">
                  {tRecent("head", { metric: RATING_METRIC_LABEL[m] })}
                </SortableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paged.map((r, i) => {
              const rank = pager.firstShown + i;
              return (
                <TableRow key={`${r.account_id}`}>
                  <TableCell className="text-center text-muted-foreground tabular-nums">
                    {rank <= 3 ? <RankMedal rank={rank as 1 | 2 | 3} className="mx-auto" /> : rank}
                  </TableCell>
                  <TableCell>
                    <PlayerName
                      region={region}
                      player={identityFromRow(r)}
                      href={ROUTES.PLAYER(region, r.nickname)}
                    />
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <a
                      href={`https://www.twitch.tv/${r.twitch_login}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-1.5 text-muted-foreground hover:text-foreground"
                    >
                      <TwitchLogoIcon className="size-4 shrink-0" weight="fill" />
                      <span className="truncate">{r.twitch_login}</span>
                      {r.twitch_verified && (
                        <Hint content={t("verified")}>
                          <SealCheckIcon className="size-4 shrink-0 text-brand" weight="fill" />
                        </Hint>
                      )}
                    </a>
                  </TableCell>
                  <TableCell className={cn("text-right font-semibold tabular-nums", r.followers == null && "text-muted-foreground")}>
                    {r.followers == null ? "—" : num(INT_FORMAT).format(r.followers)}
                  </TableCell>
                  <TableCell className={cn("hidden text-right tabular-nums lg:table-cell", r.hours_7d === 0 && "text-muted-foreground/40")}>
                    {r.hours_7d === 0 ? "—" : num({ maximumFractionDigits: 1 }).format(r.hours_7d)}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums lg:table-cell">
                    {r.avg_viewers_7d == null ? <span className="text-muted-foreground/40">—</span> : num(INT_FORMAT).format(r.avg_viewers_7d)}
                  </TableCell>
                  <TableCell className="hidden text-right text-muted-foreground tabular-nums xl:table-cell">
                    {r.peak_viewers_7d == null ? <span className="text-muted-foreground/40">—</span> : num(INT_FORMAT).format(r.peak_viewers_7d)}
                  </TableCell>
                  <TableCell className="hidden text-right text-muted-foreground tabular-nums sm:table-cell">
                    {num(INT_FORMAT).format(r.battles)}
                  </TableCell>
                  <RatingCells row={r} />
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      {pager.total > 0 && <TablePager pager={pager} />}
    </>
  );
}
