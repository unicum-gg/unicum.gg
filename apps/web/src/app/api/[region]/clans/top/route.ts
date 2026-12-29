import { ratingMetricFromCookie } from "@unicum.gg/shared";
import { jsonResponse } from "@/services/openapi/json-response";
import { withRating } from "@/services/openapi/rating-fields";
import * as S from "@/services/openapi/schemas";
import {
  getTopClansByMetric,
  TopClansPeriod,
} from "@unicum.gg/core/wargaming/wot/clans/top";
import { getTopClansByLanguage } from "@/services/wargaming/wot/clans/top/by-language";
import { isRegion } from "@unicum.gg/wargaming";
import { attachClanBadges } from "@/services/clans/attach-badges";
import { TopClansResponse } from "./schema.api";
import { measured } from "@/services/perf";

/**
 * Top clans
 * @description Clan leaderboard for a region.
 * @pathParams regionParams
 * @queryParams clansTopQuery
 * @response TopClansResponse
 * @tag Clans
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/clans/top", () => GET__perf(...args));
}
async function GET__perf(
  req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }

  const url = new URL(req.url);
  // `clanPeriodField` enum values match `TopClansPeriod`; unknown/missing falls
  // back to the lifetime ranking.
  const period = S.clanPeriodField
    .catch(TopClansPeriod.Overall)
    .parse(url.searchParams.get("period"));
  const limitParam = url.searchParams.get("limit");
  const limit = Math.max(
    1,
    Math.min(
      S.CLANS_TOP_MAX_LIMIT,
      Number(limitParam) || S.TOP_DEFAULT_LIMIT,
    ),
  );
  // Caller may pin a metric via ?metric= (any RatingMetric); otherwise default.
  const metric = ratingMetricFromCookie(url.searchParams.get("metric"));

  // `lang` on the wire, because `language` elsewhere in the API asks for the
  // language the ANSWER is written in. This one selects rows, not prose. The
  // old name is still read, and deprecated in the document: dropping it outright
  // would answer an existing caller with a complete board rather than tell them
  // their filter was ignored.
  const lang =
    url.searchParams.get("lang") ?? url.searchParams.get("language");
  const withLanguages = url.searchParams.get("languages") === "true";
  const strict = url.searchParams.get("strict") === "true";

  // The same window the player board carries, for the same reason and against
  // the same cron: both rankings are rewritten once an hour. This one carried no
  // cache header at all, which is the hole the player board's own comment
  // describes: the pages reading it are ISR, so a reader never reached the
  // endpoint, but paging does, and so does every caller of the public API, each
  // paying for an uncached aggregate over the region's clans.
  const CACHE = {
    "cache-control": "public, max-age=60, s-maxage=600, stale-while-revalidate=300",
  };

  try {
    if (lang || withLanguages) {
      // Language boards scope either window to the clans declaring the
      // language (`strict` = the clan declares only that one).
      const { results, computedAt } = await getTopClansByLanguage(
        region,
        metric,
        lang,
        limit,
        strict,
        period,
      );
      return jsonResponse(
        TopClansResponse,
        {
          results: withRating(await attachClanBadges(region, results), metric, "avg_wnx"),
          computed_at: computedAt?.toISOString() ?? null,
        },
        { headers: CACHE },
      );
    }
    const { results, computedAt } = await getTopClansByMetric(
      region,
      metric,
      period,
      limit,
    );
    return jsonResponse(
      TopClansResponse,
      {
        results: withRating(await attachClanBadges(region, results), metric, "avg_wnx"),
        computed_at: computedAt?.toISOString() ?? null,
      },
      { headers: CACHE },
    );
  } catch (err) {
    console.error(`[api/${region}/clans/top] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
