import { getClanIdByAddress } from "@unicum.gg/core/clans/address";
import { getClanOnslaught } from "@unicum.gg/core/wargaming/wot/players/onslaught-clan-record";
import { isRegion } from "@unicum.gg/wargaming";
import { jsonResponse } from "@/services/openapi/json-response";
import { measured } from "@/services/perf";
import { attachPlayerCrests } from "@/services/players/attach-badges";
import { ClanOnslaughtResponse } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * Clan Onslaught record
 * @description This clan's record in Onslaught (Competitive 7): where it placed on each season's clan board (our own fold of the player board, by the clan each player wore on it), and which of its players held a place on the selected season, the newest unless `season` names another. 404 when the tag is unknown in this region.
 * @pathParams clanLiveParams
 * @queryParams onslaughtHistoryQuery
 * @response ClanOnslaughtResponse
 * @tag Clans
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/clans/{tag}/onslaught", () =>
    GET__perf(...args),
  );
}
async function GET__perf(
  req: Request,
  { params }: { params: Promise<{ region: string; tag: string }> },
) {
  const { region, tag } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const clanId = await getClanIdByAddress(region, decodeURIComponent(tag));
  if (clanId == null) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  const season = new URL(req.url).searchParams.get("season") ?? undefined;
  const data = await getClanOnslaught(region, clanId, season);
  const members = await attachPlayerCrests(region, data.members);
  return jsonResponse(
    ClanOnslaughtResponse,
    { ...data, members },
    { headers: { "cache-control": "public, max-age=300" } },
  );
}
