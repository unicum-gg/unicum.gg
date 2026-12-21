import { isRegion } from "@unicum.gg/wargaming";
import { getTankRow } from "@unicum.gg/core/wargaming/wot/tanks/dataset";
import {
  getTankBoardPosition,
  TANK_BOARD_MIN_BATTLES,
  TANK_BOARD_SIZE,
} from "@unicum.gg/core/wargaming/wot/players/top/by-tank/position";
import { attachPlayerBadges } from "@/services/players/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { NO_STORE, readOwnAccount } from "@/services/own-position";
import { TankTopPlayersMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * My record on a tank
 * @description The signed-in player's career on one vehicle, read live from their newest snapshot of it, and their place on its top players board under each rating when they are in it. The board keeps its top 30 per rating and is recomputed nightly, so a place further down is reported as null rather than estimated. The subject is the session. Signed out, or signed in on another server, answers with no record rather than an error. 404 if the region's catalogue has no vehicle with this slug.
 * @pathParams tankParams
 * @response TankTopPlayersMeResponse
 * @tag Tanks
 * @openapi
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ region: string; slug: string }> },
) {
  const { region, slug } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const row = await getTankRow(region, decodeURIComponent(slug));
  if (!row) return Response.json({ error: "not_found" }, { status: 404 });
  const { account, accountId } = await readOwnAccount(region);
  const empty = {
    ...account,
    player: null,
    ranks: { wn7: null, wn8: null, wnx: null },
    ranked: 0,
    min_battles: TANK_BOARD_MIN_BATTLES,
    board_size: TANK_BOARD_SIZE,
  };
  if (accountId == null) return jsonResponse(TankTopPlayersMeResponse, empty, NO_STORE);
  try {
    const { record, ranks, ranked } = await getTankBoardPosition(
      region,
      row.identity.tankId,
      accountId,
    );
    const [player] = record ? await attachPlayerBadges(region, [record]) : [null];
    return jsonResponse(
      TankTopPlayersMeResponse,
      { ...empty, player, ranks, ranked },
      NO_STORE,
    );
  } catch (err) {
    console.error(`[api/${region}/tanks/${slug}/top-players/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
