import { headers } from "next/headers";
import { auth } from "@unicum.gg/core/auth";
import { findClans, readFinderPlayer } from "@unicum.gg/core/recruitment";
import { isRegion } from "@unicum.gg/wargaming";
import { attachClanBadges } from "@/services/clans/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { clanRow, playerSubject, readRecruitmentQuery } from "@/services/recruitment";
import { wgIdentityFromEmail } from "@/lib/wg-session";
import { ClanFinderMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

// One reader's own ranking: never in a shared cache.
const NO_STORE = { headers: { "cache-control": "private, no-store" } };

/**
 * Clans for me
 * @description The clans with room for one more, ranked by how well each fits the signed-in player (rating, rhythm and language), their own clan left out. Signed out, or signed in on another server, is not an error: it answers with no ranking and says which, so the page can offer the sign-in or the right server.
 * @pathParams regionParams
 * @queryParams recruitmentQuery
 * @response ClanFinderMeResponse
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
  const session = await auth.api.getSession({ headers: await headers() });
  const wg = wgIdentityFromEmail(session?.user?.email);
  const empty = {
    signed_in: Boolean(session?.user && wg),
    account_region: wg?.region ?? null,
    player: null,
    results: [],
    total: 0,
  };
  if (!session?.user || !wg || wg.region !== region) {
    return jsonResponse(ClanFinderMeResponse, empty, NO_STORE);
  }

  const { limit, metric, lang } = readRecruitmentQuery(req);
  try {
    const player = await readFinderPlayer(region, wg.accountId);
    if (!player) return jsonResponse(ClanFinderMeResponse, empty, NO_STORE);
    const { results, total } = await findClans(region, {
      metric,
      lang,
      player,
      limit,
    });
    return jsonResponse(
      ClanFinderMeResponse,
      {
        ...empty,
        player: playerSubject(player),
        results: await attachClanBadges(region, results.map(clanRow)),
        total,
      },
      NO_STORE,
    );
  } catch (err) {
    console.error(`[api/${region}/clans/finder/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
