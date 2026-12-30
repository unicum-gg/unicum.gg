import { isRegion } from "@unicum.gg/wargaming";
import {
  listTournaments,
  type TournamentListQuery,
} from "@unicum.gg/core/tournaments/read";
import { jsonResponse } from "@/services/openapi/json-response";
import { TOURNAMENTS_PAGE_SIZE, tournamentsQuery } from "@/services/openapi/schemas";
import { TournamentsListResponse } from "./schema.api";
import { measured } from "@/services/perf";
import { csvNumbers, csvParam } from "@/services/openapi/csv-params";

export const dynamic = "force-dynamic";

/**
 * Tournaments
 * @description Wargaming's own tournaments on a region, newest first: the nightly gold ladders, the seasonal clan championships, and the whole settled archive back to 2018. Filter by slice, battle type, team size, tier, title or team count, sort by any column, and page through all of it. Mirrored from the tournament system, which publishes none of this through the public game API.
 * @pathParams regionParams
 * @queryParams tournamentsQuery
 * @response TournamentsListResponse
 * @tag Tournaments
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/tournaments", () => GET__perf(...args));
}
async function GET__perf(
  req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }

  const url = new URL(req.url);
  const get = (name: string) => url.searchParams.get(name) ?? undefined;
  const parsed = tournamentsQuery.safeParse({
    show: get("show"),
    status: get("status"),
    q: get("q"),
    modes: csvParam(url.searchParams, "modes"),
    sizes: csvNumbers(url.searchParams, "sizes"),
    tiers: csvNumbers(url.searchParams, "tiers"),
    featured: get("featured"),
    range_column: get("range_column"),
    range_min: get("range_min"),
    range_max: get("range_max"),
    sort: get("sort"),
    dir: get("dir"),
    limit: get("limit"),
    offset: get("offset"),
  });
  if (!parsed.success) {
    return Response.json({ error: "invalid_query" }, { status: 400 });
  }

  const {
    range_column: rangeColumn,
    range_min: rangeMin,
    range_max: rangeMax,
    ...rest
  } = parsed.data;
  const query: TournamentListQuery = {
    ...rest,
    rangeColumn,
    rangeMin,
    rangeMax,
    limit: parsed.data.limit ?? TOURNAMENTS_PAGE_SIZE,
    offset: parsed.data.offset ?? 0,
  };
  const data = await listTournaments(region, query);
  return jsonResponse(TournamentsListResponse, data, {
    // The live rows move as teams register, so this is short. The archive
    // behind them never changes, but it shares the page with them.
    headers: { "cache-control": "public, max-age=300" },
  });
}
