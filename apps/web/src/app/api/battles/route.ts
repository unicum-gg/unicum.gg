import { RegionCapability, regionsWith } from "@unicum.gg/shared";
import { jsonResponse } from "@/services/openapi/json-response";
import { battlesCatalogPayload } from "@/services/battles/catalog-response";
import { contentLanguage } from "@/services/openapi/locale";
import { measured } from "@/services/perf";
import { BattlesCatalogResponse } from "@/app/api/[region]/battles/schema.api";

export const dynamic = "force-dynamic";

/**
 * Battles and replays
 * @description Every archived `.wotreplay` across every server at once, whether the unicum.gg mod sent it or a player uploaded it on the site, each drawn from the player who recorded it, which is the one point of view a replay holds: the map, the mode, their vehicle, what they did and what they had fitted, and a 2D replay on the battle's own page. Region-less because a replay is not a rating: a map, a vehicle and a damage figure mean the same thing on every server, so there is nothing to compare within a realm. `/{region}/battles` is the same catalogue narrowed to one, and every row says which realm it came from. Ranked by the recorder's damage by default, or their assisted damage, experience or kills, or by date (`recent`). Filtered by mode, map and game update on the battle, and by vehicle and result on the recorder (`version=latest` for the newest update the catalogue holds). A recorder who keeps their battle list private is left out, with their replays.
 * @queryParams battlesCatalogQuery
 * @response BattlesCatalogResponse
 * @tag Players
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /battles", () => GET__perf(...args));
}
async function GET__perf(req: Request) {
  // Only the realms that serve the section, so a realm whose readers cannot
  // feed it is not silently pooled into a list it has no part in.
  const { payload, served } = await battlesCatalogPayload(
    req,
    regionsWith(RegionCapability.Battles),
  );
  return jsonResponse(
    BattlesCatalogResponse,
    payload,
    contentLanguage(served, {
      headers: {
        "cache-control":
          "public, max-age=0, s-maxage=120, stale-while-revalidate=300",
      },
    }),
  );
}
