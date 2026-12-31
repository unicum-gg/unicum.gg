import { type RatingMetric, wnRatingMetric } from "@unicum.gg/shared/constants/rating";

/** What the streamers board can be sorted by. */
export enum StreamersSortKey {
  Rating = "rating",
  Rating30d = "rating-30d",
  Followers = "followers",
  Battles = "battles",
  Hours = "hours",
  AvgViewers = "avg-viewers",
  PeakViewers = "peak-viewers",
}

export enum StreamersSortDirection {
  Asc = "asc",
  Desc = "desc",
}

export type StreamersSort = { key: StreamersSortKey; direction: StreamersSortDirection };

/** The rating first, highest first: the site ranks players by rating. */
export const DEFAULT_STREAMERS_SORT: StreamersSort = {
  key: StreamersSortKey.Rating,
  direction: StreamersSortDirection.Desc,
};

/** The fields a row needs to be sorted, which every board row carries. */
export type SortableStreamer = {
  account_id: number;
  battles: number;
  followers: number | null;
  hours_7d: number;
  avg_viewers_7d: number | null;
  peak_viewers_7d: number | null;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  pr?: number | null;
  wtr?: number | null;
  wn7_30d: number | null;
  wn8_30d: number | null;
  wnx_30d: number | null;
};

function valueOf(row: SortableStreamer, key: StreamersSortKey, metric: RatingMetric): number | null {
  switch (key) {
    case StreamersSortKey.Rating:
      return row[metric] ?? null;
    case StreamersSortKey.Rating30d:
      // PR and WTR have no 30-day figure, so the column reads the WN fallback.
      return row[`${wnRatingMetric(metric)}_30d`];
    case StreamersSortKey.Followers:
      return row.followers;
    case StreamersSortKey.Battles:
      return row.battles;
    case StreamersSortKey.Hours:
      return row.hours_7d;
    case StreamersSortKey.AvgViewers:
      return row.avg_viewers_7d;
    case StreamersSortKey.PeakViewers:
      return row.peak_viewers_7d;
  }
}

/**
 * The rows in the order the reader picked, for the metric the navbar shows.
 *
 * A missing value sorts last in BOTH directions: a channel nobody has read
 * yet, or an account with no 30-day battle, is unknown rather than zero, and
 * reversing the order must not put a column of dashes on top. Ties keep a
 * stable order on the account id, so a re-render never reshuffles them.
 */
export function sortStreamers<T extends SortableStreamer>(
  rows: T[],
  sort: StreamersSort,
  metric: RatingMetric,
): T[] {
  const factor = sort.direction === StreamersSortDirection.Asc ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = valueOf(a, sort.key, metric);
    const vb = valueOf(b, sort.key, metric);
    if (va == null && vb == null) return a.account_id - b.account_id;
    if (va == null) return 1;
    if (vb == null) return -1;
    if (va !== vb) return (va - vb) * factor;
    return a.account_id - b.account_id;
  });
}

/** A click on a heading: the same column flips, another one starts highest first. */
export function nextStreamersSort(current: StreamersSort, key: StreamersSortKey): StreamersSort {
  if (current.key !== key) return { key, direction: StreamersSortDirection.Desc };
  return {
    key,
    direction:
      current.direction === StreamersSortDirection.Desc
        ? StreamersSortDirection.Asc
        : StreamersSortDirection.Desc,
  };
}
