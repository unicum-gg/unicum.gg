"use client";

import { useOwnRowInView } from "@/components/own-row/in-view";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import { TablePager, usePagination } from "@/components/table-pager";
import PAGINATION from "@/constants/pagination";
import {
  type RangeColumn,
  useLeaderboardFilter,
} from "@/hooks/use-leaderboard-filter";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelTitle,
} from "@/components/panel";
import { Table, TableBody } from "@/components/ui/table";
import {
  RAMPAGE_TABLE_CLASS,
  RampageBoardHead,
  RampageBoardRow,
  type RampageRow,
} from "@/components/players/list/rampage/row";
import { goToBoardPage, jumpToOwnRow } from "@/components/own-row/jump";
import {
  RampageOwnRow,
  useRampagePosition,
} from "@/components/players/list/rampage/own-row";
import { cn } from "@/lib/utils";
import {
  DEFAULT_RAMPAGE_SORT,
  isRampageSort,
  RampageSort,
  TankBattleMode,
} from "@unicum.gg/shared";
import { unicum } from "@/services/sdk";
import type { Region } from "@unicum.gg/wargaming";
import { FilterSubject } from "@/components/filter-subject";
import { useTranslation } from "@/hooks/use-translation";
import { tankModeName } from "@/components/game-name";

// Mirror the API contract (PLAYERS_TOP_MAX_LIMIT): pull the whole ranking (up
// to 1000) and paginate client-side. Kept local so this client component does
// not pull the server-side schemas module into the browser bundle.
const MAX_ROWS = 1000;

export type { RampageRow } from "@/components/players/list/rampage/row";

export function RampageBoard({
  region,
  initialResults,
  page,
}: {
  region: Region;
  initialResults: RampageRow[];
  /** The page this render is of, from the route's own `/page/[n]` segment. */
  page?: number;
}) {

  const { t } = useTranslation("components/players/list/rampage/view");
  const { t: tOwn } = useTranslation("components/players/list/rampage/board");
  const { t: tGame } = useTranslation("game/vocabulary");
  const mode = tankModeName(TankBattleMode.Fallout, tGame);
  // The page is prerendered (ISR) at the canonical view (HR sort), seeded here
  // with the full ranking as `initialResults`, then paginated client-side. A
  // column click re-ranks the WHOLE board, so it re-fetches the full ranking in
  // that order through the SDK (a different set of players, not a reorder of the
  // loaded page); pagination resets to page 1 on the new list.
  const [sort, setSort] = useState<RampageSort>(DEFAULT_RAMPAGE_SORT);
  const [results, setResults] = useState(initialResults);
  const [loading, setLoading] = useState(false);

  // Client-side filter over the loaded ranking (search by name/clan + a min/max
  // range on any metric). It narrows the current top-N, it does not re-rank.
  const searchFields = useCallback(
    (r: RampageRow) => [r.nickname, r.clan_tag],
    [],
  );
  const rangeCols = useMemo<RangeColumn<RampageRow>[]>(
    () => [
      { key: "mr", label: "MR", value: (r) => r.mr },
      { key: "battles", label: t("columns.battles"), value: (r) => r.battles },
      {
        key: "winrate",
        label: "WR %",
        value: (r) => (r.battles > 0 ? (r.wins / r.battles) * 100 : null),
      },
      {
        key: "survival",
        label: t("columns.survival-percent"),
        value: (r) => (r.battles > 0 ? (r.survived / r.battles) * 100 : null),
      },
      {
        key: "damage",
        label: t("columns.damage"),
        value: (r) => (r.battles > 0 ? r.damage / r.battles : null),
      },
    ],
    [t],
  );
  const { filtered, filters } = useLeaderboardFilter(results, {
    searchFields,
    rangeCols,
    initialRangeCol: "hr",
    syncUrl: true,
  });

  const { paged, pager } = usePagination(filtered, PAGINATION.SIZE.LEADERBOARD, {
    initialPage: page,
    // Links rather than buttons, since a route serves every page they name. A
    // caller that hands no page has no `/page/[n]` of its own, and a link there
    // would be a crawl onto the first page under a second address.
    crawlable: page !== undefined,
  });

  const fetchAll = (s: RampageSort) =>
    unicum
      .region(region)
      .players.rampage({ sort: s, limit: MAX_ROWS })
      .then((res) => res.results as unknown as RampageRow[]);

  // Reflect the sort in the URL without a Next navigation (plain
  // `history.replaceState`, no RSC round-trip), keeping the default-sort URL
  // clean and preserving shareable deep links.
  function syncUrl(s: RampageSort) {
    const params = new URLSearchParams(window.location.search);
    if (s !== DEFAULT_RAMPAGE_SORT) params.set("sort", s);
    else params.delete("sort");
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      qs ? `${window.location.pathname}?${qs}` : window.location.pathname,
    );
  }

  async function changeSort(s: RampageSort) {
    if (s === sort) return;
    setSort(s);
    syncUrl(s);
    setLoading(true);
    try {
      setResults(await fetchAll(s));
    } finally {
      setLoading(false);
    }
  }

  // Adopt a `?sort=` deep link once on mount (window.location is only readable
  // client-side; the page itself is static). Fetches that sort's full ranking.
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    const raw = new URLSearchParams(window.location.search).get("sort");
    if (raw && isRampageSort(raw) && raw !== DEFAULT_RAMPAGE_SORT) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- deep link is only readable client-side after mount (the page is static)
      void changeSort(raw);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  // The reader's own row, under the column the board is sorted by.
  const position = useRampagePosition(region, sort);
  const own = position?.player?.account_id ?? null;
  const onPage = own != null && paged.some((r) => r.account_id === own);
  // Shown until the reader's row is on screen, not merely on the page: a row
  // further down the page is still one the reader cannot see.
  const ownInView = useOwnRowInView(onPage, `${sort}:${pager.firstShown}`);
  // Every row of the column on screen is loaded, so a place within them names
  // a page; a click on the floating row goes there, dropping any filter.
  const ownRank = position?.rank ?? null;
  const jump =
    ownRank != null && ownRank <= results.length
      ? () =>
          jumpToOwnRow(
            () => goToBoardPage(pager, ownRank),
            filters.clear,
          )
      : undefined;

  return (
    <Panel>
      <PanelHeader>
        <PanelTitle>
          {t("board", { count: results.length, mode })}
        </PanelTitle>
      </PanelHeader>
      <PanelContent className="p-0">
        {results.length > 0 && (
          <div className="border-b border-fd-border px-4 py-2.5">
            <LeaderboardFilterBar filters={filters} searchNoun={FilterSubject.Players} />
          </div>
        )}
        {results.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-muted-foreground">
            {tOwn("no-ranked-rampage-players")}</div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-muted-foreground">
            {tOwn("no-player-matches-the-current")}</div>
        ) : (
          <Table
            aria-busy={loading}
            className={cn(RAMPAGE_TABLE_CLASS, "transition-opacity", loading && "opacity-60")}
          >
            <RampageBoardHead sort={sort} onSort={changeSort} />
            <TableBody>
              {paged.map((r, i) => (
                <RampageBoardRow
                  key={r.account_id}
                  region={region}
                  row={r}
                  rank={pager.firstShown + i}
                  highlight={r.account_id === own}
                />
              ))}
            </TableBody>
          </Table>
        )}
        {position && !ownInView && (
          <RampageOwnRow region={region} sort={sort} position={position} onJump={jump} />
        )}
        {pager.total > 0 && <TablePager pager={pager} />}
      </PanelContent>
    </Panel>
  );
}
