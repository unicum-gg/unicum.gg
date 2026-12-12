import { RatingMetric, wnRatingMetric } from "@unicum.gg/shared";

/**
 * Names the ranked figure on a leaderboard row.
 *
 * Core carries a board's ranked value as `wnx` (or `avg_wnx` for a clan)
 * whatever the metric, and its 30-day companion as `wnx_30d`. A caller asking
 * for `metric=wn7` then read a WN7 under a WNX label, which is what the AI
 * chat's model bench tripped on, and any external caller would too. So the
 * wire says which metric each figure is: `metric` and `rating` for the ranked
 * value, `metric_30d` and `rating_30d` for the 30-day one, which is the WN
 * fallback on a PR or WTR board (Wargaming's account ratings have no 30-day
 * figure). The legacy fields stay for the callers already reading them.
 *
 * The schema half is written out in each route's `schema.api.ts` rather than
 * shared from here: next-openapi-gen resolves a Zod object imported from
 * another file unreliably, and documents it empty.
 */
export function withRating<T extends Record<string, unknown>>(
  rows: T[],
  metric: RatingMetric,
  valueKey: "wnx" | "avg_wnx",
) {
  const metric30d = wnRatingMetric(metric);
  return rows.map((row) => ({
    ...row,
    metric,
    rating: (row[valueKey] as number | null | undefined) ?? null,
    ...("wnx_30d" in row
      ? { metric_30d: metric30d, rating_30d: (row.wnx_30d as number | null | undefined) ?? null }
      : {}),
  }));
}
