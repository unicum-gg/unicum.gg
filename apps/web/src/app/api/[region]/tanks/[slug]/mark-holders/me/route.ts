import { isRegion } from "@unicum.gg/wargaming";
import { getTankRow } from "@unicum.gg/core/wargaming/wot/tanks/dataset";
import { getTankMarkPosition } from "@unicum.gg/core/wargaming/wot/players/top/by-tank/position";
import { jsonResponse } from "@/services/openapi/json-response";
import { NO_STORE, readOwnAccount } from "@/services/own-position";
import { TankMarkHoldersMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * My place among a tank's mark holders
 * @description The signed-in player's row among the holders of Marks of Excellence on one vehicle, at their place however deep, ties sharing a place: inside the listed 500 it is the list's own place, past it the holders with more marks or the same marks in fewer battles, plus one. A player holding no mark we have read on it gets their battles on the vehicle instead. The subject is the session. Signed out, or signed in on another server, answers with no position rather than an error. 404 if the region's catalogue has no vehicle with this slug.
 * @pathParams tankParams
 * @response TankMarkHoldersMeResponse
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
  const empty = { ...account, holder: null, listed: false, battles: null, rank: null, ranked: 0 };
  if (accountId == null) return jsonResponse(TankMarkHoldersMeResponse, empty, NO_STORE);
  try {
    const { holder, record, rank, listed, ranked } = await getTankMarkPosition(
      region,
      row.identity.tankId,
      accountId,
    );
    return jsonResponse(
      TankMarkHoldersMeResponse,
      {
        ...empty,
        holder,
        listed,
        rank,
        ranked,
        battles: record && record.battles > 0 ? record.battles : null,
      },
      NO_STORE,
    );
  } catch (err) {
    console.error(`[api/${region}/tanks/${slug}/mark-holders/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
