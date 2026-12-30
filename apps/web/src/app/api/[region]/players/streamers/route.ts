import { jsonResponse } from "@/services/openapi/json-response";
import { attachPlayerBadges } from "@/services/players/attach-badges";
import { getStreamersBoard } from "@unicum.gg/core/twitch/streamers-board";
import { isRegion } from "@unicum.gg/wargaming";
import { StreamersBoardResponse } from "./schema.api";
import { measured } from "@/services/perf";

/**
 * Streamers leaderboard
 * @description Every Twitch streamer linked to an account of the region, with that account's ratings and the channel's followers. Unranked and whole, at most a couple of hundred rows: sort it however you need.
 * @pathParams regionParams
 * @response StreamersBoardResponse
 * @tag Players
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/players/streamers", () => GET__perf(...args));
}
async function GET__perf(
  _req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  try {
    const rows = await getStreamersBoard(region);
    return jsonResponse(StreamersBoardResponse, {
      results: (await attachPlayerBadges(region, rows)).map((row) => ({
        ...row,
        last_battle_at: row.last_battle_at?.toISOString() ?? null,
      })),
    });
  } catch (err) {
    console.error(`[api/${region}/players/streamers] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
