import { ratingMetricFromCookie } from "@unicum.gg/shared";
import { TopClansPeriod } from "@unicum.gg/core/wargaming/wot/clans/top";
import { isRegion } from "@unicum.gg/wargaming";
import { attachClanBadges } from "@/services/clans/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { withRating } from "@/services/openapi/rating-fields";
import * as S from "@/services/openapi/schemas";
import { NO_STORE, readOwnAccount } from "@/services/own-position";
import {
  getTopClanPosition,
  readPlayerClanId,
} from "@/services/wargaming/wot/clans/top/position";
import { TopClansMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * My clan's place on the clan leaderboard
 * @description The signed-in player's clan as a row of the region's clan leaderboard, with its rank under the same metric, window and language as the board, however deep it is. The subject is the session. Signed out, on another server or clanless answers with no position rather than an error.
 * @pathParams regionParams
 * @queryParams clansTopMeQuery
 * @response TopClansMeResponse
 * @tag Clans
 * @openapi
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const { account, accountId } = await readOwnAccount(region);
  const empty = { ...account, in_clan: false, clan: null, rank: null, ranked: 0 };
  if (accountId == null) return jsonResponse(TopClansMeResponse, empty, NO_STORE);

  const url = new URL(req.url);
  const metric = ratingMetricFromCookie(url.searchParams.get("metric"));
  const period = S.clanPeriodField
    .catch(TopClansPeriod.Overall)
    .parse(url.searchParams.get("period"));
  try {
    const clanId = await readPlayerClanId(region, accountId);
    if (clanId == null) return jsonResponse(TopClansMeResponse, empty, NO_STORE);
    const { row, rank, ranked } = await getTopClanPosition(region, metric, clanId, {
      period,
      language: url.searchParams.get("lang"),
      strict: url.searchParams.get("strict") === "true",
    });
    const [clan] = row
      ? withRating(await attachClanBadges(region, [row]), metric, "avg_wnx")
      : [null];
    return jsonResponse(
      TopClansMeResponse,
      { ...empty, in_clan: true, clan, rank, ranked },
      NO_STORE,
    );
  } catch (err) {
    console.error(`[api/${region}/clans/top/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
