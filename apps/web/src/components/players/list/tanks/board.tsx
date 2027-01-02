"use client";

import { useOwnRowInView } from "@/components/own-row/in-view";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toRoman } from "roman-numerals";
import { FilterSubject } from "@/components/filter-subject";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import {
  TANKS_TABLE_CLASS,
  TanksBoardHead,
  TanksBoardRow,
  type TanksRow,
} from "@/components/players/list/tanks/row";
import { TanksOwnRow, useTanksPosition } from "@/components/players/list/tanks/own-row";
import { goToBoardPage, jumpToOwnRow } from "@/components/own-row/jump";
import { TablePager, usePagination } from "@/components/table-pager";
import PAGINATION from "@/constants/pagination";
import {
  type RangeColumn,
  useLeaderboardFilter,
} from "@/hooks/use-leaderboard-filter";
import { Table, TableBody } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/use-translation";
import {
  DEFAULT_TANKS_BOARD_SORT,
  isTanksBoardSort,
  tankCountAtTier,
} from "@unicum.gg/shared";
import { unicum } from "@/services/sdk";
import type { Region } from "@unicum.gg/wargaming";

export type { TanksRow } from "@/components/players/list/tanks/row";

// Mirror the API contract (PLAYERS_TOP_MAX_LIMIT): pull the whole ranking and
// paginate client-side, kept local so the server schemas stay out of the bundle.
const MAX_ROWS = 1000;

/**
 * Who has played the most tanks.
 *
 * Every column ranks a different population, so a header click re-fetches
 * rather than reordering the rows already loaded: the account with the most
 * tanks overall is not the one with the most tier X tanks. Same mechanism as
 * the marks board, including the `?sort=` deep link the static page can only
 * read after mount.
 */
export function TanksBoard({
  region,
  initialResults,
  tiers,
  language,
  strict,
  page,
}: {
  region: Region;
  initialResults: TanksRow[];
  /** Tier columns, ascending. */
  tiers: number[];
  /** The language view this board is of, so a re-fetch keeps the filter. */
  language: string | null;
  strict: boolean;
  /** The page this render is of, from the route's own `/page/[n]` segment. */
  page?: number;
}) {
  const { t } = useTranslation("components/players/list/tanks/board");
  const { t: tView } = useTranslation("components/players/list/view");

  const [sort, setSort] = useState<string>(DEFAULT_TANKS_BOARD_SORT);
  const [results, setResults] = useState(initialResults);
  const [loading, setLoading] = useState(false);

  const searchFields = useCallback(
    (r: TanksRow) => [r.nickname, r.clan_tag],
    [],
  );
  const rangeCols = useMemo<RangeColumn<TanksRow>[]>(
    () => [
      { key: "tanks", label: t("played"), value: (r) => r.tanks },
      ...tiers.map((tier) => ({
        key: `tier${tier}`,
        label: t("tier", { tier: toRoman(tier) }),
        value: (r: TanksRow) => tankCountAtTier(r.tanks_by_tier, tier),
      })),
      { key: "garage", label: t("garage"), value: (r) => r.garage },
      { key: "battles", label: tView("battles"), value: (r) => r.battles },
    ],
    [t, tView, tiers],
  );
  const { filtered, filters } = useLeaderboardFilter(results, {
    searchFields,
    rangeCols,
    initialRangeCol: "tanks",
    syncUrl: true,
  });

  const { paged, pager } = usePagination(filtered, PAGINATION.SIZE.LEADERBOARD, {
    initialPage: page,
    crawlable: page !== undefined,
  });

  const fetchAll = (s: string) =>
    unicum
      .region(region)
      .players.tanks({
        sort: s,
        limit: MAX_ROWS,
        ...(language ? { lang: language } : {}),
        ...(strict ? { strict: "true" as const } : {}),
      })
      .then((res) => res.results as unknown as TanksRow[]);

  // The ranking column in the URL, with no RSC round trip, keeping the
  // default-sort address clean so a shared canonical link stays canonical.
  function syncUrl(s: string) {
    const params = new URLSearchParams(window.location.search);
    if (s !== DEFAULT_TANKS_BOARD_SORT) params.set("sort", s);
    else params.delete("sort");
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      qs ? `${window.location.pathname}?${qs}` : window.location.pathname,
    );
  }

  async function changeSort(s: string) {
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

  // Adopt a `?sort=` deep link once on mount: the page is static, so the query
  // is only readable here.
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    const raw = new URLSearchParams(window.location.search).get("sort");
    if (raw && isTanksBoardSort(raw) && raw !== DEFAULT_TANKS_BOARD_SORT) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- deep link is only readable client-side after mount (the page is static)
      void changeSort(raw);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  // The reader's own row, under the same sort and language as the board.
  const position = useTanksPosition(region, sort, language, strict);
  const own = position?.player?.account_id ?? null;
  const onPage = own != null && paged.some((r) => r.account_id === own);
  const ownInView = useOwnRowInView(onPage, `${sort}:${pager.firstShown}`);
  const ownRank = position?.rank ?? null;
  const jump =
    ownRank != null && ownRank <= results.length
      ? () => jumpToOwnRow(() => goToBoardPage(pager, ownRank), filters.clear)
      : undefined;

  if (results.length === 0) {
    return (
      <div className="px-4 py-12 text-center text-sm text-muted-foreground">
        {t("empty")}
      </div>
    );
  }

  return (
    <>
      <div className="border-b border-fd-border px-4 py-2.5">
        <LeaderboardFilterBar
          filters={filters}
          searchNoun={FilterSubject.Players}
        />
      </div>
      {filtered.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-muted-foreground">
          {t("no-match")}
        </div>
      ) : (
        <Table
          aria-busy={loading}
          className={cn(TANKS_TABLE_CLASS, "transition-opacity", loading && "opacity-60")}
        >
          <TanksBoardHead tiers={tiers} sort={sort} onSort={changeSort} />
          <TableBody>
            {paged.map((r, i) => (
              <TanksBoardRow
                key={r.account_id}
                region={region}
                row={r}
                rank={pager.firstShown + i}
                tiers={tiers}
                sort={sort}
                highlight={r.account_id === own}
              />
            ))}
          </TableBody>
        </Table>
      )}
      {position && !ownInView && (
        <TanksOwnRow
          region={region}
          tiers={tiers}
          sort={sort}
          position={position}
          onJump={jump}
        />
      )}
      {pager.total > 0 && <TablePager pager={pager} />}
    </>
  );
}
