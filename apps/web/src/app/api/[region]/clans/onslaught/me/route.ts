import { getOnslaughtClanPosition } from "@unicum.gg/core/wargaming/wot/players/onslaught-clan-position";
import { isRegion } from "@unicum.gg/wargaming";
import { attachClanBadges } from "@/services/clans/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { NO_STORE, readOwnAccount } from "@/services/own-position";
import { readPlayerClanId } from "@/services/wargaming/wot/clans/top/position";
import { OnslaughtClansMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * My clan's place on the Onslaught clan board
 * @description The signed-in player's clan as a row of a season's Onslaught clan board (the current season unless `season` names another), at the board's own place. The subject is the session. Signed out, on another server or clanless answers with no position rather than an error.
 * @pathParams regionParams
 * @queryParams onslaughtMeQuery
 * @response OnslaughtClansMeResponse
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
  if (accountId == null) return jsonResponse(OnslaughtClansMeResponse, empty, NO_STORE);

  const season = new URL(req.url).searchParams.get("season") ?? undefined;
  try {
    const clanId = await readPlayerClanId(region, accountId);
    if (clanId == null) return jsonResponse(OnslaughtClansMeResponse, empty, NO_STORE);
    const { row, rank, ranked } = await getOnslaughtClanPosition(region, clanId, season);
    const [clan] = row?.clan_id != null
      ? await attachClanBadges(region, [{ ...row, clan_id: row.clan_id }])
      : [null];
    return jsonResponse(
      OnslaughtClansMeResponse,
      { ...empty, in_clan: true, clan, rank, ranked },
      NO_STORE,
    );
  } catch (err) {
    console.error(`[api/${region}/clans/onslaught/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
