import {
  TournamentRangeColumn,
  TournamentShow,
  TournamentSortBy,
  TournamentSortDir,
} from "@unicum.gg/shared/wot/tournaments";
import { TournamentGameMode } from "@unicum.gg/wargaming";

/**
 * What the catalogue's controls add up to, read from the URL and sent to the
 * API.
 *
 * The board used to hold all of this in React state and filter the hundred rows
 * the server had handed down. Now the server answers each view, so the URL is
 * the state: it is what the fetch is keyed on, what a shared link carries, and
 * what Back restores. Keeping the translation between the two vocabularies in
 * one pure module is the point, because the two differ on purpose. The URL
 * keeps the short singular names the board has published for months (`?mode=`,
 * `?rc=`), which existing links still carry, and the API uses the plural names
 * its array parameters are documented under (`modes`, `range_column`): writing
 * that mapping twice is how a filter comes to narrow the rows on screen without
 * narrowing the query behind them.
 */
export type TournamentQuery = {
  show: TournamentShow;
  modes: TournamentGameMode[];
  sizes: number[];
  tiers: number[];
  featured: boolean;
  /** As typed, trimmed only at the edges, since a search for `1 VS 1` has a
   * space in the middle that matters. */
  q: string;
  rangeColumn: TournamentRangeColumn;
  /** Kept as the reader typed them rather than as numbers: an empty box and a
   * zero are different filters, and a half-typed `-` must not become NaN. */
  rangeMin: string;
  rangeMax: string;
  sort: TournamentSortBy | null;
  dir: TournamentSortDir;
  page: number;
};

export const TOURNAMENTS_PAGE_SIZE = 50;

/** The view the server renders: the realm's own opening slice, nothing else
 * narrowed, first page. Anything differing from this is a view only the client
 * can have asked for, which is what decides whether the board fetches. */
export function defaultTournamentQuery(
  opensOn: TournamentShow,
): TournamentQuery {
  return {
    show: opensOn,
    modes: [],
    sizes: [],
    tiers: [],
    featured: false,
    q: "",
    rangeColumn: TournamentRangeColumn.Teams,
    rangeMin: "",
    rangeMax: "",
    sort: null,
    dir: TournamentSortDir.Desc,
    page: 1,
  };
}

const isShow = (v: string): v is TournamentShow =>
  (Object.values(TournamentShow) as string[]).includes(v);
const isSortBy = (v: string): v is TournamentSortBy =>
  (Object.values(TournamentSortBy) as string[]).includes(v);
const isRangeColumn = (v: string): v is TournamentRangeColumn =>
  (Object.values(TournamentRangeColumn) as string[]).includes(v);
const isGameMode = (v: string): v is TournamentGameMode =>
  (Object.values(TournamentGameMode) as string[]).includes(v);

function list(params: URLSearchParams, name: string): string[] {
  return (params.get(name) ?? "").split(",").filter(Boolean);
}

/**
 * The query a URL names, with anything unreadable falling back to the default.
 *
 * Nothing here rejects: a reader cannot see the URL they were sent, so a chip
 * naming a battle type the game has retired narrows by the others rather than
 * emptying the page, and `?sort=nonsense` reads as the catalogue's own order.
 */
export function parseTournamentQuery(
  search: string,
  opensOn: TournamentShow,
): TournamentQuery {
  const params = new URLSearchParams(search);
  const base = defaultTournamentQuery(opensOn);
  const show = params.get("show");
  const sort = params.get("sort");
  const rc = params.get("rc");
  const page = Number(params.get("page"));
  return {
    show: show && isShow(show) ? show : base.show,
    modes: list(params, "mode").filter(isGameMode),
    sizes: list(params, "size").map(Number).filter(Number.isFinite),
    tiers: list(params, "tier").map(Number).filter(Number.isFinite),
    featured: params.get("featured") === "1",
    q: params.get("q") ?? "",
    rangeColumn: rc && isRangeColumn(rc) ? rc : base.rangeColumn,
    rangeMin: params.get("min") ?? "",
    rangeMax: params.get("max") ?? "",
    sort: sort && isSortBy(sort) ? sort : null,
    dir:
      params.get("dir") === TournamentSortDir.Asc
        ? TournamentSortDir.Asc
        : TournamentSortDir.Desc,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/**
 * The query written back as URL params, on top of whatever else the address
 * already carries.
 *
 * A value equal to the default is DELETED rather than written, which is what
 * keeps the plain catalogue URL plain and keeps the canonical of page one free
 * of parameters that change nothing. That is also why `opensOn` has to be
 * passed in: on a realm whose tournaments have all settled the opening slice is
 * All, and compared against a constant the board would write `?show=all` onto
 * the very view it opens with.
 */
export function writeTournamentQuery(
  search: string,
  query: TournamentQuery,
  opensOn: TournamentShow,
): string {
  const params = new URLSearchParams(search);
  const base = defaultTournamentQuery(opensOn);
  const put = (name: string, value: string, fallback = "") => {
    if (value && value !== fallback) params.set(name, value);
    else params.delete(name);
  };
  put("show", query.show, base.show);
  put("mode", query.modes.join(","));
  put("size", query.sizes.join(","));
  put("tier", query.tiers.join(","));
  put("featured", query.featured ? "1" : "");
  put("q", query.q.trim());
  // The range column alone filters nothing, so it only earns a place in the URL
  // once one of its bounds is set.
  const banded = query.rangeMin.trim() !== "" || query.rangeMax.trim() !== "";
  put("rc", banded ? query.rangeColumn : "");
  put("min", query.rangeMin.trim());
  put("max", query.rangeMax.trim());
  put("sort", query.sort ?? "");
  put("dir", query.sort ? query.dir : "", TournamentSortDir.Desc);
  put("page", query.page > 1 ? String(query.page) : "");
  return params.toString();
}

/** Whether this is the view the server already rendered, in which case the
 * board shows what it was handed instead of asking for it again. */
export function isDefaultTournamentQuery(
  query: TournamentQuery,
  opensOn: TournamentShow,
): boolean {
  return writeTournamentQuery("", query, opensOn) === "";
}

/**
 * The count the server's page-range guard is judged against.
 *
 * The CATALOGUE's, never the slice's, and the difference is a live 404 rather
 * than a nicety. The server can only prerender one slice, since the page is
 * ISR and cannot read `searchParams`, while a reader changes slice from the
 * browser: so the addresses that EXIST are bounded by everything the realm
 * holds, and the rows a given one shows are the browser's business. Judged on
 * the slice instead, Europe knew six pages of open tournaments and answered
 * 404 to page 7 of its own archive, which is where the whole feature lives.
 *
 * It is still a bound: a page past the catalogue is a 404, so no number anybody
 * tries is a live URL and the section still has a last page.
 */
export function tournamentRangeBound(payload: {
  totalCount: number;
  catalogueCount: number;
}): number {
  // A slice cannot be larger than the catalogue it is cut from, so this only
  // ever reads the catalogue. It takes the larger of the two anyway, because
  // the one way to get this wrong again is a caller passing them the wrong way
  // round, and erring towards a page that renders beats erring towards a 404.
  return Math.max(payload.catalogueCount, payload.totalCount);
}

/** The query as the API's own parameter names, for the SDK call. */
export function tournamentApiQuery(query: TournamentQuery): Record<
  string,
  string | number | boolean | string[] | number[] | undefined
> {
  const number = (raw: string) => {
    const value = Number(raw.trim());
    return raw.trim() !== "" && Number.isFinite(value) ? value : undefined;
  };
  const min = number(query.rangeMin);
  const max = number(query.rangeMax);
  const banded = min !== undefined || max !== undefined;
  return {
    show: query.show,
    modes: query.modes.length ? query.modes : undefined,
    sizes: query.sizes.length ? query.sizes : undefined,
    tiers: query.tiers.length ? query.tiers : undefined,
    featured: query.featured || undefined,
    q: query.q.trim() || undefined,
    range_column: banded ? query.rangeColumn : undefined,
    range_min: min,
    range_max: max,
    sort: query.sort ?? undefined,
    dir: query.sort ? query.dir : undefined,
    limit: TOURNAMENTS_PAGE_SIZE,
    offset: (query.page - 1) * TOURNAMENTS_PAGE_SIZE,
  };
}
