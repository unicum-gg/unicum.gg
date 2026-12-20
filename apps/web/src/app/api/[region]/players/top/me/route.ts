import { headers } from "next/headers";
import { auth } from "@unicum.gg/core/auth";
import { parseTierFloor, ratingMetricFromCookie } from "@unicum.gg/shared";
import { TopPlayersPeriod } from "@unicum.gg/core/wargaming/wot/players/top/period";
import * as S from "@/services/openapi/schemas";
import { isRegion } from "@unicum.gg/wargaming";
import { attachPlayerBadges } from "@/services/players/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { withRating } from "@/services/openapi/rating-fields";
import { getTopPlayerPosition } from "@/services/wargaming/wot/players/top/position";
import { LIFETIME_BOARD_MIN_BATTLES } from "@/services/wargaming/wot/players/top/by-language";
import { wgIdentityFromEmail } from "@/lib/wg-session";
import { TopPlayersMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

const NO_STORE = { headers: { "cache-control": "private, no-store" } };

/**
 * My place on the player leaderboard
 * @description The signed-in player's row and rank on the region's player leaderboard (lifetime, or a recent window at a tier floor, optionally narrowed to a language), by the chosen metric, however deep it is. The subject is the session: there is no parameter naming a player. Signed out, or signed in on another server, answers with no position rather than an error.
 * @pathParams regionParams
 * @queryParams playersTopMeQuery
 * @response TopPlayersMeResponse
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
  const session = await auth.api.getSession({ headers: await headers() });
  const wg = wgIdentityFromEmail(session?.user?.email);
  const empty = {
    signed_in: Boolean(session?.user && wg),
    account_region: wg?.region ?? null,
    player: null,
    rank: null,
    ranked: 0,
    min_battles: LIFETIME_BOARD_MIN_BATTLES,
  };
  if (!session?.user || !wg || wg.region !== region) {
    return jsonResponse(TopPlayersMeResponse, empty, NO_STORE);
  }

  const url = new URL(req.url);
  const metric = ratingMetricFromCookie(url.searchParams.get("metric"));
  // The same reading as `/players/top`, so the place is on the board asked for.
  const period = S.periodField
    .catch(TopPlayersPeriod.Overall)
    .parse(url.searchParams.get("period"));
  const minTier = parseTierFloor(url.searchParams.get("min_tier"));
  const language = url.searchParams.get("lang");
  const strict = url.searchParams.get("strict") === "true";
  try {
    const { row, rank, ranked, minBattles } = await getTopPlayerPosition(
      region,
      metric,
      wg.accountId,
      { period, minTier, language, strict },
    );
    const [player] = row
      ? withRating(await attachPlayerBadges(region, [row]), metric, "wnx")
      : [null];
    return jsonResponse(
      TopPlayersMeResponse,
      { ...empty, player, rank, ranked, min_battles: minBattles },
      NO_STORE,
    );
  } catch (err) {
    console.error(`[api/${region}/players/top/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
