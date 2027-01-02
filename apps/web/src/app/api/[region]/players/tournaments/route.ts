import { jsonResponse } from "@/services/openapi/json-response";
import { measured } from "@/services/perf";
import { attachPlayerBadges } from "@/services/players/attach-badges";
import { readCompetitivePlayers } from "@unicum.gg/core/tournaments/rating/board";
import { readForecastTrackRecord } from "@unicum.gg/core/tournaments/rating/forecast";
import {
  COMPETITIVE_ACTIVE_DAYS,
  COMPETITIVE_MIN_MATCHES,
  CompetitiveFormat,
  hasCompetitiveRating,
  ratingReliability,
} from "@unicum.gg/shared";
import { isRegion } from "@unicum.gg/wargaming";
import { CompetitivePlayersResponse } from "./schema.api";

/**
 * Competitive rating leaderboard
 * @description Players ranked by a skill rating learned from every 7v7 Onslaught tournament match we mirror, rated per player from the rosters rather than per team. Ranked: ten matches or more, the last inside 180 days. Rebuilt nightly. Also carries how often the rating's tournament forecast picks the winner over the trailing year.
 * @pathParams regionParams
 * @response CompetitivePlayersResponse
 * @tag Players
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/players/tournaments", () => GET__perf(...args));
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
    const [board, record] = published
      ? await Promise.all([
          readCompetitivePlayers(region, format),
          readForecastTrackRecord(region, format),
        ])
      : [{ rows: [], computedAt: null }, null];
    const rows = await attachPlayerBadges(region, board.rows);
    return jsonResponse(CompetitivePlayersResponse, {
      format,
      published,
      computed_at: board.computedAt?.toISOString() ?? null,
      min_matches: COMPETITIVE_MIN_MATCHES,
      active_days: COMPETITIVE_ACTIVE_DAYS,
      players: rows.map((r) => ({
        ...r,
        reliability: ratingReliability(r.matches),
        last_match_at: r.last_match_at.toISOString(),
      })),
      forecast_record: record && {
        since: record.since.toISOString(),
        matches: record.matches,
        correct: record.correct,
      },
    });
  } catch (err) {
    console.error(`[api/${region}/players/tournaments] failed:`, err);
    return Response.json({ error: "internal_error" }, { status: 500 });
  }
}
