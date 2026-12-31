import { jsonResponse } from "@/services/openapi/json-response";
import { attachPlayerBadges } from "@/services/players/attach-badges";
import {
  getStreamerSamplingSince,
  getStreamersBoard,
} from "@unicum.gg/core/twitch/streamers-board";
import { samplingCoversWindow, STREAMER_STATS_DAYS } from "@unicum.gg/shared";
import { isRegion } from "@unicum.gg/wargaming";
import { StreamersBoardResponse } from "./schema.api";
import { measured } from "@/services/perf";

/**
 * Streamers leaderboard
 * @description Every Twitch streamer linked to an account of the region, with that account's ratings, the channel's followers and its hours and viewers over the last 7 days. Unranked and whole, at most a couple of hundred rows: sort it however you need.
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
    const [rows, since] = await Promise.all([
      getStreamersBoard(region),
      getStreamerSamplingSince(),
    ]);
    return jsonResponse(StreamersBoardResponse, {
      results: (await attachPlayerBadges(region, rows)).map((row) => ({
        ...row,
        last_battle_at: row.last_battle_at?.toISOString() ?? null,
      })),
      stats_days: STREAMER_STATS_DAYS,
      viewers_since: since?.toISOString() ?? null,
      viewers_window_full: samplingCoversWindow(since),
    });
  } catch (err) {
    console.error(`[api/${region}/players/streamers] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
