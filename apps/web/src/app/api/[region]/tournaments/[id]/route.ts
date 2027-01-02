import { isRegion } from "@unicum.gg/wargaming";
import { getTournament } from "@unicum.gg/core/tournaments/read";
import {
  readForecastRecord,
  readTournamentForecast,
} from "@unicum.gg/core/tournaments/rating/forecast";
import { jsonResponse } from "@/services/openapi/json-response";
import { TournamentDetailResponse } from "./schema.api";
import { measured } from "@/services/perf";

export const dynamic = "force-dynamic";

/**
 * Tournament
 * @description One tournament in full: its rules and prize breakdown, its map pool with each map's per-side spawns, every registered team with its roster of account ids, and the whole bracket with per-match scores, maps and placements. On a 7v7 Onslaught tournament still to be decided, also who the tournament rating favours: each team against its field and each tie still to be played. On every 7v7 Onslaught tournament, how often that forecast is right: this tournament's decided ties as it called them before play, and the trailing year's record with its calibration. 404 when the id is unknown on this region.
 * @pathParams tournamentParams
 * @response TournamentDetailResponse
 * @tag Tournaments
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/tournaments/{id}", () => GET__perf(...args));
}
async function GET__perf(
  _req: Request,
  { params }: { params: Promise<{ region: string; id: string }> },
) {
  const { region, id } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const tournamentId = Number(id);
  if (!Number.isSafeInteger(tournamentId) || tournamentId <= 0) {
    return Response.json({ error: "invalid_id" }, { status: 400 });
  }

  const data = await getTournament(region, tournamentId);
  if (!data) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  const [forecast, forecastRecord] = await Promise.all([
    readTournamentForecast(region, data),
    readForecastRecord(region, data),
  ]);
  return jsonResponse(TournamentDetailResponse, { ...data, forecast, forecastRecord }, {
    headers: { "cache-control": "public, max-age=300" },
  });
}
