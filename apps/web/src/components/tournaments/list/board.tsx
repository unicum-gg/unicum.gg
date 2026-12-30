"use client";

import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { StarIcon } from "@phosphor-icons/react";
import Image from "next/image";
import Link from "@/components/link";
import { useCallback, useMemo, useSyncExternalStore } from "react";
import useSWR from "swr";
import { tierBand } from "@/components/tournaments/tier-label";
import { Panel, PanelContent, PanelHeader, PanelTitle } from "@/components/panel";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import { TournamentFacetBar } from "./facet-bar";
import type { TournamentFacets } from "./facets";
import { SegmentedControl } from "@/components/segmented-control";
import { TablePager, usePagination } from "@/components/table-pager";
import {
  nextSort,
  SortDirection,
  SortHead,
} from "@/components/tournaments/sort-head";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ROUTES from "@/constants/routes";
import { TournamentStatusBadge } from "@/components/tournaments/status-badge";
import type {
  LeaderboardFilters,
  RangeColumn,
} from "@/hooks/use-leaderboard-filter";
import {
  readSearch,
  subscribeToParams,
  writeSearch,
} from "@/lib/url-param-store";
import { unicum } from "@/services/sdk";
import { styles } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  teamFormat,
  TournamentShow,
  TournamentSortDir,
} from "@unicum.gg/shared";
import type { TournamentFacetOptions } from "@unicum.gg/core/tournaments/read";
import {
  REGION_LABEL,
  TournamentStatus,
  type Region,
  type TournamentGameMode,
} from "@unicum.gg/wargaming";
import { TournamentSortColumn, type TournamentSortState } from "./sorting";
import {
  isDefaultTournamentQuery,
  parseTournamentQuery,
  TOURNAMENTS_PAGE_SIZE,
  tournamentApiQuery,
  type TournamentQuery,
  writeTournamentQuery,
} from "./query";
import { FilterSubject } from "@/components/filter-subject";

/** The band as this table shows it: the numeral, or its own placeholder. */
const tierBandOrDash = (from: number | null, to: number | null) =>
  tierBand(from, to) ?? DASH;

const DASH = "—";

const DATE_PATTERN = "d MMM yyyy" /* UTC */;

/** The three views, in the order they are offered. Open and settled are the two
 * real questions ("can I still enter" / "what happened"), and All is what a
 * realm whose tournaments have all finished opens on. */
const FILTERS = [
  TournamentShow.Open,
  TournamentShow.Completed,
  TournamentShow.All,
];

/** The columns a reader may band, named for the filter bar. The server applies
 * the band, so these carry no `value` reader: nothing here narrows rows in the
 * browser any more. */
const RANGE_COLUMNS: RangeColumn<TournamentListRow>[] = [
  { key: "teams", label: "Teams", value: (r) => r.confirmedTeams },
  { key: "tier", label: "Tier", value: (r) => r.tierFrom ?? r.tierTo },
  { key: "format", label: "Team size", value: (r) => r.minPlayersInTeam },
];

/** Add or drop one value of a chip set. */
function toggled<T>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((v) => v !== value)
    : [...values, value];
}

/** No URL to read before hydration, which is also exactly the view the server
 * rendered. */
const emptySearch = () => "";

export type TournamentListRow = {
  id: number;
  title: string;
  status: TournamentStatus;
  gameModes: TournamentGameMode[];
  tierFrom: number | null;
  tierTo: number | null;
  minPlayersInTeam: number;
  maxPlayersInTeam: number;
  confirmedTeams: number;
  startAt: Date;
  registrationTill: Date | null;
  prize: string | null;
  /** Wargaming's own editorial flag: the championships and series, as against
   * the automated dailies. */
  isFeatured: boolean;
  /** The organiser's logo. Asia holds a handful of values that are not URLs, so
   * callers test for `http` rather than for null. */
  logoUrl: string | null;
};

/**
 * The catalogue's own page size.
 *
 * Fifty, as it has always drawn, except that the fifty are now cut by the
 * server: the board used to be handed a window of a hundred rows and paginate
 * it in the browser, which made page 2 the last page a reader could reach on
 * every realm. China is where that stopped being theoretical, holding 1,308
 * tournaments of which 100 were reachable, but Europe's 13,548 were just as
 * walled off and nobody had noticed because its first page is what anyone
 * wanted.
 */
const PAGE_SIZE = TOURNAMENTS_PAGE_SIZE;

/**
 * The tournament catalogue for a region, paged and filtered by the server.
 *
 * Every control writes to the URL and the URL is what the fetch is keyed on, so
 * a filtered view is a link someone can send, Back leaves the page as it found
 * it, and a reader on page 27 of the Chinese archive is looking at rows nobody
 * had to ship to them.
 *
 * The server renders ONE view, the realm's own opening slice at page one, and
 * the page stays ISR for it: that is the view a crawler indexes and the one
 * almost every reader opens. Anything else is fetched in the browser, which is
 * the trade this takes over reading `searchParams` on the server. Reading them
 * would turn the whole section dynamic, first visit included, on one of the
 * most opened pages on the site, to prerender views that are explicitly not
 * worth indexing.
 */
export function TournamentsBoard({
  region,
  rows,
  totalCount,
  facets: facetOptions,
  opensOn,
  page: serverPage,
}: {
  region: Region;
  /** One page of the catalogue, as the server cut it. */
  rows: TournamentListRow[];
  /** Tournaments in the slice, across every page. */
  totalCount: number;
  /** The values the slice holds, for the chip rows to offer. */
  facets: TournamentFacetOptions;
  /** Which slice this realm is worth opening on. */
  opensOn: TournamentShow;
  /** The page the route named, which the URL takes over at hydration. */
  page: number;
}) {
  const { date } = useFormat();
  const { t } = useTranslation("components/tournaments/list/board");
  const { t: tGame } = useTranslation("game/vocabulary");

  // The whole query string rather than a param at a time: every control here
  // reads several of them, and a store per name would wake this component once
  // per param on a single change.
  const search = useSyncExternalStore(
    subscribeToParams,
    readSearch,
    emptySearch,
  );
  const query = useMemo(
    () => ({
      ...parseTournamentQuery(search, opensOn),
      // Before hydration there is no URL to read, so the page is the route's.
      page: search === "" ? serverPage : parseTournamentQuery(search, opensOn).page,
    }),
    [search, opensOn, serverPage],
  );
  const isServerView =
    isDefaultTournamentQuery(query, opensOn) && serverPage === query.page;

  const update = useCallback(
    (patch: Partial<TournamentQuery>) => {
      const next = { ...query, ...patch };
      // Any filter resets to the first page, which is what a reader expects and
      // what stops a narrowed list opening past its own end. Paging is the one
      // change that keeps the page it names.
      if (!("page" in patch)) next.page = 1;
      writeSearch(writeTournamentQuery(window.location.search, next, opensOn));
    },
    [query, opensOn],
  );

  // The server's own answer stands in for the view it rendered, so the opening
  // page costs no request and every other view is one.
  const { data } = useSWR(
    ["tournaments", region, search, serverPage] as const,
    () =>
      unicum
        .region(region)
        .tournaments.list(
          tournamentApiQuery(query) as Parameters<
            ReturnType<typeof unicum.region>["tournaments"]["list"]
          >[0],
        ),
    {
      fallbackData: isServerView
        ? ({ results: rows, totalCount, facets: facetOptions, opensOn } as never)
        : undefined,
      // The rows already on screen stay there while the next page is read, so
      // paging does not empty the table under the reader.
      keepPreviousData: true,
      revalidateOnFocus: false,
    },
  );

  const shown = (data?.results ?? rows) as TournamentListRow[];
  const shownTotal = data?.totalCount ?? totalCount;
  const options = (data?.facets ?? facetOptions) as TournamentFacetOptions;

  const { paged, pager } = usePagination(shown, PAGE_SIZE, {
    serverTotal: shownTotal,
    initialPage: serverPage,
    // Links rather than buttons, since this board IS the page's subject and a
    // crawler would otherwise never see past page one. The filtered views are
    // deliberately not offered that way: `?page=` still works on them, and
    // their deep pages are not worth a crawl budget.
    crawlable: isDefaultTournamentQuery(
      { ...query, page: 1 },
      opensOn,
    ),
  });

  const facets: TournamentFacets = {
    modes: options.modes,
    modesSel: new Set(query.modes),
    toggleMode: (mode) => update({ modes: toggled(query.modes, mode) }),
    sizes: options.sizes,
    sizesSel: new Set(query.sizes),
    toggleSize: (size) => update({ sizes: toggled(query.sizes, size) }),
    tiers: options.tiers,
    tiersSel: new Set(query.tiers),
    toggleTier: (tier) => update({ tiers: toggled(query.tiers, tier) }),
    featuredOnly: query.featured,
    toggleFeatured: () => update({ featured: !query.featured }),
    hasFeatured: options.hasFeatured,
    active:
      query.featured ||
      query.modes.length > 0 ||
      query.sizes.length > 0 ||
      query.tiers.length > 0,
    clear: () =>
      update({ modes: [], sizes: [], tiers: [], featured: false }),
  };

  const filters: LeaderboardFilters<TournamentListRow> = {
    query: query.q,
    setQuery: (v) => update({ q: v }),
    rangeCol: query.rangeColumn,
    setRangeCol: (k) =>
      update({ rangeColumn: k as TournamentQuery["rangeColumn"] }),
    minVal: query.rangeMin,
    setMinVal: (v) => update({ rangeMin: v }),
    maxVal: query.rangeMax,
    setMaxVal: (v) => update({ rangeMax: v }),
    rangeCols: RANGE_COLUMNS,
    activeRangeCol: RANGE_COLUMNS.find((c) => c.key === query.rangeColumn),
    resultCount: shownTotal,
    totalCount: shownTotal,
    active:
      query.q.trim() !== "" ||
      query.rangeMin.trim() !== "" ||
      query.rangeMax.trim() !== "",
    clear: () => update({ q: "", rangeMin: "", rangeMax: "" }),
  };

  const sort: TournamentSortState = query.sort
    ? {
        column: query.sort as unknown as TournamentSortColumn,
        direction: query.dir as unknown as SortDirection,
      }
    : null;

  function toggleSort(column: TournamentSortColumn) {
    const next = nextSort(sort, column);
    update({
      sort: (next?.column ?? null) as TournamentQuery["sort"],
      dir: (next?.direction ?? TournamentSortDir.Desc) as TournamentQuery["dir"],
    });
  }

  const filter = query.show;
  const changeFilter = (next: TournamentShow) => update({ show: next });

  return (
    <Panel>
      <PanelHeader
        screenLines={false}
        className="flex flex-wrap items-center justify-between gap-2 border-b border-fd-border"
      >
        <PanelTitle>
          {t("region-tournaments", {
            region: REGION_LABEL[region],
            count: shownTotal,
          })}
        </PanelTitle>
        <SegmentedControl
          segments={FILTERS.map((id) => ({ id, label: t(`filter.${id}`) }))}
          active={filter}
          onSelect={changeFilter}
        />
      </PanelHeader>
      <PanelContent className="p-0">
        {shownTotal === 0 && !facets.active && !filters.active ? (
          <p className={cn(styles.mutedDescription, "p-4")}>
            {t("nothing-here-right-now-wargaming")}</p>
        ) : (
          <>
            <div className="flex flex-col gap-2 border-b border-fd-border px-4 py-2.5">
              <LeaderboardFilterBar filters={filters} searchNoun={FilterSubject.Tournaments} />
              <TournamentFacetBar facets={facets} />
            </div>
            {shownTotal === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                {t("no-tournament-matches-the-current")}</div>
            ) : (
              <Table
                className={cn(
                  // Fixed, like the leaderboards: the title column then takes
                  // whatever is left and truncates, instead of growing until it
                  // pushed the status badge onto a second line and made every
                  // row a different height.
                  "my-0! table-fixed",
                  "[&_td]:min-w-0 [&_td]:py-1.5! [&_th]:py-2!",
                  "[&_tbody_td:first-child]:pl-4! [&_tbody_td:last-child]:pr-4!",
                  "[&_thead_th:first-child]:pl-4! [&_thead_th:last-child]:pr-4!",
                  "[&_thead_th:first-child>button]:pl-4!",
                )}
              >
                <TableHeader>
                  <TableRow>
                    <SortHead
                      column={TournamentSortColumn.Date}
                      state={sort}
                      onToggle={toggleSort}
                      className="w-32 whitespace-nowrap"
                    >
                      {t("date")}</SortHead>
                    <SortHead
                      column={TournamentSortColumn.Title}
                      state={sort}
                      onToggle={toggleSort}
                    >
                      {t("tournament")}</SortHead>
                    <TableHead className="w-40">{t("status")}</TableHead>
                    <TableHead className="hidden w-32 whitespace-nowrap md:table-cell">
                      {t("mode")}</TableHead>
                    <SortHead
                      column={TournamentSortColumn.Tier}
                      state={sort}
                      onToggle={toggleSort}
                      className="w-20 text-end!"
                    >
                      {t("tier")}</SortHead>
                    <SortHead
                      column={TournamentSortColumn.Format}
                      state={sort}
                      onToggle={toggleSort}
                      className="w-24 text-end! whitespace-nowrap"
                    >
                      {t("format")}</SortHead>
                    <SortHead
                      column={TournamentSortColumn.Teams}
                      state={sort}
                      onToggle={toggleSort}
                      className="w-24 text-end!"
                    >
                      {t("teams")}</SortHead>
                    <TableHead className="hidden w-28 lg:table-cell">{t("prize")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap text-fd-muted-foreground tabular-nums">
                        {date(DATE_PATTERN).format(r.startAt)}
                      </TableCell>
                      <TableCell className="truncate">
                        {/* The organiser's logo, which is what tells two
                            identically-named dailies apart at a glance and gives
                            the branded series their identity. */}
                        {r.logoUrl?.startsWith("http") && (
                          <Image
                            src={r.logoUrl}
                            alt=""
                            width={40}
                            height={40}
                            className="mr-1.5 inline size-5 align-[-4px] object-contain"
                          />
                        )}
                        {/* Wargaming's own editorial flag, the only thing
                            separating a championship paying cash from the 51st
                            daily 1v1. */}
                        {r.isFeatured && (
                          <StarIcon
                            weight="fill"
                            className="mr-1.5 inline size-3.5 align-[-2px] text-amber-500"
                            aria-label={t("featured-tournament")}
                          />
                        )}
                        <Link
                          href={ROUTES.TOURNAMENT(region, r.id)}
                          className="font-medium hover:underline"
                          title={r.title}
                        >
                          {r.title}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <TournamentStatusBadge status={r.status} settled />
                      </TableCell>
                      <TableCell className="hidden truncate text-fd-muted-foreground md:table-cell">
                        {r.gameModes
                          .map((m) => tGame(`tournament-modes.${m}`))
                          .join(", ") || DASH}
                      </TableCell>
                      <TableCell className="text-end tabular-nums">
                        {tierBandOrDash(r.tierFrom, r.tierTo)}
                      </TableCell>
                      <TableCell className="text-end whitespace-nowrap tabular-nums">
                        {teamFormat(r.minPlayersInTeam)}
                      </TableCell>
                      <TableCell className="text-end tabular-nums">
                        {r.confirmedTeams}
                      </TableCell>
                      <TableCell className="hidden truncate text-fd-muted-foreground lg:table-cell">
                        {r.prize ?? DASH}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {pager.total > 0 && <TablePager pager={pager} />}
          </>
        )}
      </PanelContent>
    </Panel>
  );
}
