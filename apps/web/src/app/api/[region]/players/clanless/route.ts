import { findClanless, recruitmentLanguages } from "@unicum.gg/core/recruitment";
import { isRegion } from "@unicum.gg/wargaming";
import { attachPlayerBadges } from "@/services/players/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { measured } from "@/services/perf";
import { clanlessRow, readDaysWithoutClan, readRecruitmentQuery } from "@/services/recruitment";
import { ClanlessResponse } from "./schema.api";

/**
 * Clanless players
 * @description Active players with no clan, ranked by rating. The ranking by fit for one clan is `/me`, for the signed-in player's own clan only.
 * @pathParams regionParams
 * @queryParams clanlessQuery
 * @response ClanlessResponse
 * @tag Players
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/players/clanless", () => GET__perf(...args));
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
      findClanless(region, {
        metric,
        lang,
        clan: null,
        limit,
        daysWithoutClan: readDaysWithoutClan(req),
      }),
      recruitmentLanguages(region, "players"),
    ]);
    return jsonResponse(
      ClanlessResponse,
      {
        results: await attachPlayerBadges(region, results.map(clanlessRow)),
        languages,
        total,
        computed_at: computedAt?.toISOString() ?? null,
      },
      {
        headers: {
          "cache-control":
            "public, max-age=300, s-maxage=600, stale-while-revalidate=3600",
        },
      },
    );
  } catch (err) {
    console.error(`[api/${region}/players/clanless] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
