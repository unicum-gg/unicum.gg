import { isRegion } from "@unicum.gg/wargaming";
import {
  StrongholdPeriod,
  StrongholdSort,
  StrongholdTier,
} from "@unicum.gg/shared";
import { attachClanBadges } from "@/services/clans/attach-badges";
import { getStrongholdPosition } from "@/services/clans/stronghold-position";
import { jsonResponse } from "@/services/openapi/json-response";
import { NO_STORE, readOwnAccount } from "@/services/own-position";
import { readPlayerClanId } from "@/services/wargaming/wot/clans/top/position";
import { StrongholdTopMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

/** A query value read as one of an enum's members, else the default. */
function oneOf<E extends string>(values: E[], raw: string | null, fallback: E): E {
  return values.includes(raw as E) ? (raw as E) : fallback;
}

/**
 * My clan's place on a Stronghold board
 * @description The signed-in player's clan as a row of a Stronghold board (one mode/tier, window and column, as the board takes them), with its rank however deep it is. The subject is the session. Signed out, on another server or clanless answers with no position rather than an error.
 * @pathParams regionParams
 * @queryParams strongholdTopQuery
 * @response StrongholdTopMeResponse
 * @tag Clans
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
  const empty = { ...account, in_clan: false, clan: null, rank: null, ranked: 0 };
  if (accountId == null) return jsonResponse(StrongholdTopMeResponse, empty, NO_STORE);

  const url = new URL(req.url);
  const tier = oneOf(Object.values(StrongholdTier), url.searchParams.get("tier"), StrongholdTier.T10);
  const sort = oneOf(Object.values(StrongholdSort), url.searchParams.get("sort"), StrongholdSort.Rating);
  const period = oneOf(
    Object.values(StrongholdPeriod),
    url.searchParams.get("period"),
    StrongholdPeriod.Overall,
  );
  try {
    const clanId = await readPlayerClanId(region, accountId);
    if (clanId == null) return jsonResponse(StrongholdTopMeResponse, empty, NO_STORE);
    const { row, rank, ranked } = await getStrongholdPosition(region, clanId, tier, sort, period);
    let clan = null;
    if (row) {
      // The board names its clan column `clanId`; the badge attacher reads
      // `clan_id`, so it is bridged there and back as on the board itself.
      const [decorated] = await attachClanBadges(region, [{ ...row, clan_id: row.clanId }]);
      const { clan_id, ...rest } = decorated;
      void clan_id;
      clan = rest;
    }
    return jsonResponse(
      StrongholdTopMeResponse,
      { ...empty, in_clan: true, clan, rank, ranked },
      NO_STORE,
    );
  } catch (err) {
    console.error(`[api/${region}/clans/stronghold/top/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
