import { findClans, recruitmentLanguages } from "@unicum.gg/core/recruitment";
import { isRegion } from "@unicum.gg/wargaming";
import { attachClanBadges } from "@/services/clans/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { measured } from "@/services/perf";
import { clanRow, readRecruitmentQuery } from "@/services/recruitment";
import { ClanFinderResponse } from "./schema.api";

/**
 * Clan finder
 * @description Clans with room for one more, described by their active members and ranked by their median rating. The ranking by fit for one player is `/me`, for the signed-in account only.
 * @pathParams regionParams
 * @queryParams recruitmentQuery
 * @response ClanFinderResponse
 * @tag Clans
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/clans/finder", () => GET__perf(...args));
}
async function GET__perf(
  req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const { limit, metric, lang } = readRecruitmentQuery(req);
  try {
    const [{ results, total, computedAt }, languages] = await Promise.all([
      findClans(region, { metric, lang, player: null, limit }),
      recruitmentLanguages(region, "clans"),
    ]);
    return jsonResponse(
      ClanFinderResponse,
      {
        results: await attachClanBadges(region, results.map(clanRow)),
        languages,
        total,
        computed_at: computedAt?.toISOString() ?? null,
      },
      // The pool moves hourly.
      {
        headers: {
          "cache-control":
            "public, max-age=300, s-maxage=600, stale-while-revalidate=3600",
        },
      },
    );
  } catch (err) {
    console.error(`[api/${region}/clans/finder] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
