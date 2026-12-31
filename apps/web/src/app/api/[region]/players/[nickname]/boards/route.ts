import { isRegion } from "@unicum.gg/wargaming";
import { findPlayerByNicknameInDB } from "@unicum.gg/core/players";
import { getPlayerBoardRanks } from "@unicum.gg/core/players/board-ranks";
import { jsonResponse } from "@/services/openapi/json-response";
import { PlayerBoardsResponse } from "./schema.api";
import { measured } from "@/services/perf";

export const dynamic = "force-dynamic";

/**
 * Player's place on the boards
 * @description Where the player stands on the region's tanks board (by tanks played, within its published top 1,000) and, if they stream, among its streamers (by followers). Null for a board they are not on. 404 when the player is unknown.
 * @pathParams playerLiveParams
 * @response PlayerBoardsResponse
 * @tag Players
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/players/{nickname}/boards", () => GET__perf(...args));
}
async function GET__perf(
  _req: Request,
  { params }: { params: Promise<{ region: string; nickname: string }> },
) {
  const { region, nickname } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const decoded = decodeURIComponent(nickname);
  try {
    const player = await findPlayerByNicknameInDB(region, decoded);
    if (!player) return Response.json({ error: "not_found" }, { status: 404 });
    return jsonResponse(PlayerBoardsResponse, await getPlayerBoardRanks(region, player.account_id), {
      // The counts behind it are held ten minutes.
      headers: { "cache-control": "public, max-age=600" },
    });
  } catch (err) {
    console.error(`[api/${region}/players/${decoded}/boards] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
