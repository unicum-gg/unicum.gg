"use client";

import { useOwnRowInView } from "@/components/own-row/in-view";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toRoman } from "roman-numerals";
import { FilterSubject } from "@/components/filter-subject";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import {
  MARKS_TABLE_CLASS,
  MarksBoardHead,
  MarksBoardRow,
  type MarksRow,
} from "@/components/players/list/marks/row";
import { MarksOwnRow, useMarksPosition } from "@/components/players/list/marks/own-row";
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
  DEFAULT_MARKS_SORT,
  isMarksSort,
  markCountAtTier,
} from "@unicum.gg/shared";
import { unicum } from "@/services/sdk";
import type { Region } from "@unicum.gg/wargaming";

export type { MarksRow } from "@/components/players/list/marks/row";

// Mirror the API contract (PLAYERS_TOP_MAX_LIMIT): pull the whole ranking and
// paginate client-side. Kept local so this client component does not drag the
// server-side schemas module into the browser bundle.
const MAX_ROWS = 1000;


/**
 * Who holds the most guns with three Marks of Excellence.
 *
 * Every column ranks a different population, which is why a header click
 * re-fetches instead of reordering: a player with three hundred low-tier marks
 * leads the total and is nowhere near the tier X column. Same mechanism as the
 * Rampage board, including the `?sort=` deep link the static page can only
 * read after mount.
 *
 * The tier columns come from `tiers`, which the endpoint derives from the rows,
 * so a tier the game gains becomes a column the day somebody marks a gun at it
 * and nothing here holds a list to keep in step.
 */
export function MarksBoard({
  region,
  initialResults,
  tiers,
  language,
  strict,
  page,
}: {
  region: Region;
  initialResults: MarksRow[];
  /** Tiers anybody on the board holds a three-mark gun at, ascending. */
  tiers: number[];
  /** The language view this board is of, so a re-fetch keeps the filter. */
  language: string | null;
  strict: boolean;
  /** The page this render is of, from the route's own `/page/[n]` segment. */
  page?: number;
}) {
  const { t } = useTranslation("components/players/list/marks/board");
  const { t: tView } = useTranslation("components/players/list/view");
  // The mark levels are Wargaming's own words and are already written down per
  // language, so they are read straight from the catalogue rather than being a
  // string of ours: a label that is nothing but a name has one right answer,
  // and asking a model for it is how a board comes to head a column with a
  // synonym of what the reader's own client says. The tiers are Roman numerals,
  // which every language we publish spells the same way.
  const { t: tGame } = useTranslation("game/vocabulary");

  const [sort, setSort] = useState<string>(DEFAULT_MARKS_SORT);
  const [results, setResults] = useState(initialResults);
  const [loading, setLoading] = useState(false);

  const searchFields = useCallback(
    (r: MarksRow) => [r.nickname, r.clan_tag],
    [],
  );
  const rangeCols = useMemo<RangeColumn<MarksRow>[]>(
    () => [
      { key: "marks3", label: tGame("marks.3"), value: (r) => r.marks3 },
      ...tiers.map((tier) => ({
        key: `tier${tier}`,
        label: t("tier", { tier: toRoman(tier) }),
        value: (r: MarksRow) => markCountAtTier(r.marks3_by_tier, tier),
      })),
      // The lower levels have no column of their own (the board is about the
      // third mark) but they are on every row, so the range filter is where
      // they earn their place rather than two more counts across the table.
      { key: "marks2", label: tGame("marks.2"), value: (r) => r.marks2 },
      { key: "marks1", label: tGame("marks.1"), value: (r) => r.marks1 },
      { key: "known", label: t("read"), value: (r) => r.known },
      { key: "battles", label: tView("battles"), value: (r) => r.battles },
    ],
    [t, tGame, tView, tiers],
  );
  const { filtered, filters } = useLeaderboardFilter(results, {
    searchFields,
    rangeCols,
    initialRangeCol: "marks3",
    syncUrl: true,
  });

  const { paged, pager } = usePagination(filtered, PAGINATION.SIZE.LEADERBOARD, {
    initialPage: page,
    crawlable: page !== undefined,
  });

  const fetchAll = (s: string) =>
    unicum
      .region(region)
      .players.marks({
        sort: s,
        limit: MAX_ROWS,
        ...(language ? { lang: language } : {}),
        ...(strict ? { strict: "true" as const } : {}),
      })
      .then((res) => res.results as unknown as MarksRow[]);

  // Reflect the ranking column in the URL with a plain `history.replaceState`
  // (no RSC round trip), keeping the default-sort address clean so a shared
  // link of the canonical view stays the canonical view.
  function syncUrl(s: string) {
    const params = new URLSearchParams(window.location.search);
    if (s !== DEFAULT_MARKS_SORT) params.set("sort", s);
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
    if (raw && isMarksSort(raw) && raw !== DEFAULT_MARKS_SORT) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- deep link is only readable client-side after mount (the page is static)
      void changeSort(raw);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  // The reader's own row, under the same sort and language as the board.
  const position = useMarksPosition(region, sort, language, strict);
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
          // Same compact model as the other player boards so this reads as a
          // sibling of them.
          className={cn(MARKS_TABLE_CLASS, "transition-opacity", loading && "opacity-60")}
        >
          <MarksBoardHead tiers={tiers} sort={sort} onSort={changeSort} />
          <TableBody>
            {paged.map((r, i) => (
              <MarksBoardRow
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
        <MarksOwnRow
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
