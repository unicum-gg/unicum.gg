import type { ServedRegion } from "@unicum.gg/wargaming";
import { getCachedLiveStreamers } from "@/services/twitch";
import { jsonResponse } from "@/services/openapi/json-response";
import { LiveStreamersResponse } from "./schema.api";
import { measured } from "@/services/perf";

/**
 * Live streamers
 * @description Tracked players currently live on Twitch, across all regions, with their WN7/WN8/WNX ratings. Snapshot form of the `/streamers/live/sse` stream; cached ~30s server-side.
 * @response LiveStreamersResponse
 * @tag Streamers
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /streamers/live", () => GET__perf(...args));
}
async function GET__perf() {
  const results = await getCachedLiveStreamers();
  // The payload carries `Region`, the documented response only the regions we
  // serve. Identical sets until China was declared, so this narrowing is what
  // that declaration costs at the boundary, and it is safe for the same reason
  // the realm is unreachable: nothing produces a `cn` row.
  return jsonResponse(LiveStreamersResponse, {
    results: results as (Omit<(typeof results)[number], "region"> & {
      region: ServedRegion;
    })[],
  });
}
