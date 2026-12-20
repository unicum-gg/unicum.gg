// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";
import { clanSummary, metricField } from "@/services/openapi/schemas";

/**
 * One clan board row. The ranked average used to travel only as `avg_wnx`,
 * whatever the metric, so a caller asking for `metric=wn7` read a WN7 average
 * under a WNX label. `metric` and `rating` say it plainly (see
 * `services/openapi/rating-fields`), and the legacy fields stay.
 */
export const topClansRow = clanSummary.extend({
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
  avg_wnx: z.number().nullable().optional().meta({
    description: "Deprecated: holds `rating` whatever the metric, not the WNX. Read `rating`.",
    deprecated: true,
  }),
});

/** Response of `GET /{region}/clans/top` (the clan leaderboard). */
export const TopClansResponse = z.object({
  results: z.array(topClansRow),
  computed_at: z.string().nullable(),
});
