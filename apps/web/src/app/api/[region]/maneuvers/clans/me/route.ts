import { isRegion } from "@unicum.gg/wargaming";
import { attachClanBadges } from "@/services/clans/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { getManeuversClanPosition } from "@/services/maneuvers/position";
import { NO_STORE, readOwnAccount } from "@/services/own-position";
import { readPlayerClanId } from "@/services/wargaming/wot/clans/top/position";
import { ManeuversClansMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * My clan's place on the Maneuvers clan board
 * @description The signed-in player's clan as a row of a Maneuvers clan board (the current edition unless `edition` names another), at the edition's own place. The subject is the session. Signed out, on another server or clanless answers with no position rather than an error.
 * @pathParams regionParams
 * @queryParams maneuversMeQuery
 * @response ManeuversClansMeResponse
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
  if (accountId == null) return jsonResponse(ManeuversClansMeResponse, empty, NO_STORE);

  const edition = new URL(req.url).searchParams.get("edition") || null;
  try {
    const clanId = await readPlayerClanId(region, accountId);
    if (clanId == null) return jsonResponse(ManeuversClansMeResponse, empty, NO_STORE);
    const { row, rank, ranked } = await getManeuversClanPosition(region, edition, clanId);
    let clan = null;
    if (row) {
      const [decorated] = await attachClanBadges(region, [{ ...row, clan_id: row.clanId }]);
      const { clan_id, ...rest } = decorated;
      void clan_id;
      clan = rest;
    }
    return jsonResponse(
      ManeuversClansMeResponse,
      { ...empty, in_clan: true, clan, rank, ranked },
      NO_STORE,
    );
  } catch (err) {
    console.error(`[api/${region}/maneuvers/clans/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
