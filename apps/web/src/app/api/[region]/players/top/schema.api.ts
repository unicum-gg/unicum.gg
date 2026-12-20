// Co-located response schema. The `.api.ts` suffix is required so
// next-openapi-gen scans it (it scans route.ts + `.ts` files whose name
// contains "api"); a plain `schema.ts` resolves by name but builds empty.
import { z } from "zod";
import { metricField, playerSummary } from "@/services/openapi/schemas";

/**
 * One leaderboard row. The ranked figure used to travel only as `wnx`, whatever
 * the metric, because every board row in core names it so; a caller asking for
 * `metric=wn7` then read a WN7 under a WNX label, which is exactly what the AI
 * chat's model bench tripped on. `metric` and `rating` say it plainly, and
 * `wnx` stays for the callers already reading it.
 */
export const topPlayersRow = playerSummary.extend({
  metric: metricField.meta({
    description: "Rating metric this row is ranked by (the request's `metric`).",
  }),
  rating: z.number().nullable().meta({
    description: "The value of `metric` this row is ranked on.",
  }),
  metric_30d: metricField.optional().meta({
    description:
      "Metric of `rating_30d`: `metric` itself, or WNX on a PR or WTR board, which have no 30-day figure. Present on lifetime boards.",
  }),
  rating_30d: z.number().nullable().optional().meta({
    description: "The value of `metric_30d` over the last 30 days. Present on lifetime boards.",
  }),
  wnx_30d: z.number().nullable().optional().meta({
    description: "Deprecated: holds `rating_30d` whatever the metric. Read `rating_30d`.",
    deprecated: true,
  }),
  wnx: z.number().nullable().optional().meta({
    description: "Deprecated: holds `rating` whatever the metric, not the WNX. Read `rating`.",
    deprecated: true,
  }),
});

/** Response of `GET /{region}/players/top` (the player leaderboard). */
export const TopPlayersResponse = z.object({
  results: z.array(topPlayersRow),
  computed_at: z.string().nullable(),
  /**
   * Rows this board holds, counted no deeper than its own published depth, so a
   * caller can page through it without fetching the whole ranking to find out
   * how long it is. Absent on the boards that have no bounded count to give.
   */
  total: z.number().int().optional(),
});
