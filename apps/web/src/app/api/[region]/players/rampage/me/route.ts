import { DEFAULT_RAMPAGE_SORT, isRampageSort } from "@unicum.gg/shared";
import { getRampagePosition } from "@unicum.gg/core/wargaming/wot/players/rampage";
import { isRegion } from "@unicum.gg/wargaming";
import { attachPlayerBadges } from "@/services/players/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { NO_STORE, readOwnAccount } from "@/services/own-position";
import { RampageMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * My place on the Rampage board
 * @description The signed-in player's row and rank on the region's Rampage board, under the chosen column, however deep it is. The subject is the session. Signed out, or signed in on another server, answers with no position rather than an error.
 * @pathParams regionParams
 * @queryParams rampageMeQuery
 * @response RampageMeResponse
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
  if (accountId == null) return jsonResponse(RampageMeResponse, empty, NO_STORE);

  const raw = new URL(req.url).searchParams.get("sort") ?? "";
  const sort = isRampageSort(raw) ? raw : DEFAULT_RAMPAGE_SORT;
  try {
    const { row, rank, ranked } = await getRampagePosition(region, accountId, sort);
    const [player] = row ? await attachPlayerBadges(region, [row]) : [null];
    return jsonResponse(RampageMeResponse, { ...empty, player, rank, ranked }, NO_STORE);
  } catch (err) {
    console.error(`[api/${region}/players/rampage/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
