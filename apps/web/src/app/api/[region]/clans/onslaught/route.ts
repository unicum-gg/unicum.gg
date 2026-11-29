import { attachClanBadges } from "@/services/clans/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { measured } from "@/services/perf";
import { getOnslaughtClanLeaderboard } from "@unicum.gg/core/wargaming/wot/players/onslaught-clans";
import { isRegion } from "@unicum.gg/wargaming";
import { OnslaughtClansResponse } from "./schema.api";

/**
 * Onslaught clan leaderboard
 * @description The Onslaught (Competitive 7) board read by clan. Wargaming ranks players only, so this folds one season's standings by the clan each player wore on the board: how many of its players reached Champion or Legend, how many of those are Legends, their average rating points and battles, and its best placed player. Every clan with a ranked player, in the board's own order.
 * @pathParams regionParams
 * @queryParams onslaughtHistoryQuery
 * @response OnslaughtClansResponse
 * @tag Clans
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/clans/onslaught", () => GET__perf(...args));
}
async function GET__perf(
  req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const season = new URL(req.url).searchParams.get("season") ?? undefined;

  try {
    const board = await getOnslaughtClanLeaderboard(region, season);
    // Crests for the clans we can name, in two batched lookups for the board.
    const known = board.clans.filter(
      (c): c is typeof c & { clan_id: number } => c.clan_id != null,
    );
    const decorated = new Map(
      (await attachClanBadges(region, known)).map((c) => [c.clan_id, c]),
    );
    return jsonResponse(OnslaughtClansResponse, {
      season: board.season,
      seasons: board.seasons,
      clans: board.clans.map((c) =>
        c.clan_id != null ? (decorated.get(c.clan_id) ?? c) : c,
      ),
      totals: { ranked: board.totals.ranked, in_clan: board.totals.inClan },
    });
  } catch (err) {
    console.error(`[api/${region}/clans/onslaught] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
