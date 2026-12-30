import { getTanksBoardPosition } from "@unicum.gg/core/players/tanks-board-position";
import { isRegion } from "@unicum.gg/wargaming";
import { attachPlayerBadges } from "@/services/players/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { NO_STORE, readOwnAccount } from "@/services/own-position";
import { TanksBoardMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * My place on the tanks board
 * @description The signed-in player's row and rank on the region's tanks board, under the same sort and language as the board, however deep it is. The subject is the session. Signed out, or signed in on another server, answers with no position rather than an error.
 * @pathParams regionParams
 * @queryParams tanksBoardMeQuery
 * @response TanksBoardMeResponse
 * @tag Players
 * @openapi
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const { account, accountId } = await readOwnAccount(region);
  const empty = { ...account, player: null, rank: null, ranked: 0 };
  if (accountId == null) return jsonResponse(TanksBoardMeResponse, empty, NO_STORE);

  const url = new URL(req.url);
  try {
    const { row, rank, ranked } = await getTanksBoardPosition(region, accountId, {
      sort: url.searchParams.get("sort") ?? undefined,
      language: url.searchParams.get("lang"),
      strict: url.searchParams.get("strict") === "true",
    });
    const [player] = row ? await attachPlayerBadges(region, [row]) : [null];
    return jsonResponse(
      TanksBoardMeResponse,
      {
        ...empty,
        player: player
          ? {
              ...player,
              garage_verified_at: player.garage_verified_at?.toISOString() ?? null,
              measured_at: player.measured_at.toISOString(),
            }
          : null,
        rank,
        ranked,
      },
      NO_STORE,
    );
  } catch (err) {
    console.error(`[api/${region}/players/tanks/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
