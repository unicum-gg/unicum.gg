import { attachClanBadges } from "@/services/clans/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { measured } from "@/services/perf";
import { readCompetitiveClans } from "@unicum.gg/core/tournaments/rating/board";
import {
  COMPETITIVE_CLAN_LINEUP,
  CompetitiveFormat,
  hasCompetitiveRating,
} from "@unicum.gg/shared";
import { isRegion } from "@unicum.gg/wargaming";
import { CompetitiveClansResponse } from "./schema.api";

/**
 * Competitive rating clan leaderboard
 * @description Clans ranked by the mean competitive rating of their seven best ranked players, each player counted for the clan they entered the most 7v7 Onslaught tournament matches under. Rebuilt nightly.
 * @pathParams regionParams
 * @response CompetitiveClansResponse
 * @tag Clans
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/clans/tournaments", () => GET__perf(...args));
}
async function GET__perf(
  _req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const format = CompetitiveFormat.Onslaught;
  const published = hasCompetitiveRating(region);

  try {
    const board = published
      ? await readCompetitiveClans(region, format)
      : { rows: [], computedAt: null };
    return jsonResponse(CompetitiveClansResponse, {
      format,
      published,
      computed_at: board.computedAt?.toISOString() ?? null,
      lineup_size: COMPETITIVE_CLAN_LINEUP,
      clans: await attachClanBadges(region, board.rows),
    });
  } catch (err) {
    console.error(`[api/${region}/clans/tournaments] failed:`, err);
    return Response.json({ error: "internal_error" }, { status: 500 });
  }
}
