import { getOnslaughtPosition } from "@unicum.gg/core/wargaming/wot/players/onslaught-position";
import { isRegion } from "@unicum.gg/wargaming";
import { attachPlayerBadges } from "@/services/players/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { NO_STORE, readOwnAccount } from "@/services/own-position";
import { OnslaughtMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * My place in the Onslaught standings
 * @description The signed-in player's row and Wargaming's own place for it in a season's Onslaught standings, or the place they held and lost this season. The subject is the session. Signed out, or signed in on another server, answers with no position rather than an error.
 * @pathParams regionParams
 * @queryParams onslaughtMeQuery
 * @response OnslaughtMeResponse
 * @tag Players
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
  const empty = {
    ...account,
    player: null,
    rank: null,
    ranked: 0,
    season_id: null,
    lost: null,
  };
  if (accountId == null) return jsonResponse(OnslaughtMeResponse, empty, NO_STORE);

  const season = new URL(req.url).searchParams.get("season") ?? undefined;
  try {
    const { row, rank, ranked, seasonId, lost } = await getOnslaughtPosition(
      region,
      accountId,
      season,
    );
    const [player] = row ? await attachPlayerBadges(region, [row]) : [null];
    return jsonResponse(
      OnslaughtMeResponse,
      {
        ...empty,
        player,
        rank,
        ranked,
        season_id: seasonId,
        lost: lost ? { best_rank: lost.bestRank, last_rank: lost.lastRank } : null,
      },
      NO_STORE,
    );
  } catch (err) {
    console.error(`[api/${region}/players/onslaught/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
