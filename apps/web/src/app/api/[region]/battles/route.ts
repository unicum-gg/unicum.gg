import { isRegion } from "@unicum.gg/wargaming";
import { jsonResponse } from "@/services/openapi/json-response";
import { battlesCatalogPayload } from "@/services/battles/catalog-response";
import { contentLanguage } from "@/services/openapi/locale";
import { measured } from "@/services/perf";
import { BattlesCatalogResponse } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * Battles and replays
 * @description Every battle whose `.wotreplay` file was archived, whether the unicum.gg mod sent it or a player uploaded it on the site, each drawn from the player who recorded it, which is the one point of view a replay holds: the map, the mode, their vehicle, what they did and what they had fitted, and a 2D replay on the battle's own page. Ranked by the recorder's damage by default, or their assisted damage, experience or kills, or by date (`recent`). Filtered by mode, map and game update on the battle, and by vehicle and result on the recorder (`version=latest` for the newest update the catalogue holds). A recorder who keeps their battle list private is left out, with their replays.
 * @pathParams regionParams
 * @queryParams battlesCatalogQuery
 * @response BattlesCatalogResponse
 * @tag Players
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/battles", () => GET__perf(...args));
}
async function GET__perf(
  req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const { payload, served } = await battlesCatalogPayload(req, [region]);
  return jsonResponse(
    BattlesCatalogResponse,
    payload,
    contentLanguage(served, {
      headers: {
        // A replay lands whenever a client uploads one, and a reader refreshing
        // the catalogue twice should not cost two scans of it.
        "cache-control":
          "public, max-age=0, s-maxage=120, stale-while-revalidate=300",
      },
    }),
  );
}
