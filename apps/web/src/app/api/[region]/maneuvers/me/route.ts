import { isRegion } from "@unicum.gg/wargaming";
import { attachPlayerCrests } from "@/services/players/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { getManeuversPosition } from "@/services/maneuvers/position";
import { NO_STORE, readOwnAccount } from "@/services/own-position";
import { ManeuversMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * My place on the Maneuvers player board
 * @description The signed-in player's row and the edition's own place for it on a Maneuvers player board (the current edition unless `edition` names another). The subject is the session. Signed out, or signed in on another server, answers with no position rather than an error.
 * @pathParams regionParams
 * @queryParams maneuversMeQuery
 * @response ManeuversMeResponse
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
  const empty = { ...account, player: null, rank: null, ranked: 0 };
  if (accountId == null) return jsonResponse(ManeuversMeResponse, empty, NO_STORE);

  const edition = new URL(req.url).searchParams.get("edition") || null;
  try {
    const { row, rank, ranked } = await getManeuversPosition(region, edition, accountId);
    const [player] = row ? await attachPlayerCrests(region, [row]) : [null];
    return jsonResponse(ManeuversMeResponse, { ...empty, player, rank, ranked }, NO_STORE);
  } catch (err) {
    console.error(`[api/${region}/maneuvers/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
