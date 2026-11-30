import { headers } from "next/headers";
import { auth } from "@unicum.gg/core/auth";
import {
  findClanless,
  readFinderClan,
  readFinderPlayer,
} from "@unicum.gg/core/recruitment";
import { isRegion } from "@unicum.gg/wargaming";
import { attachPlayerBadges } from "@/services/players/attach-badges";
import { jsonResponse } from "@/services/openapi/json-response";
import { clanSubject, clanlessRow, readDaysWithoutClan, readRecruitmentQuery } from "@/services/recruitment";
import { wgIdentityFromEmail } from "@/lib/wg-session";
import { ClanlessMeResponse } from "./schema.api";

export const dynamic = "force-dynamic";

const NO_STORE = { headers: { "cache-control": "private, no-store" } };

/**
 * Clanless players for my clan
 * @description The active players with no clan, ranked by how well each fits the signed-in player's own clan (its active members' rating, rhythm and language). Any member may ask. Signed out, clanless, or signed in on another server answers with no ranking rather than an error.
 * @pathParams regionParams
 * @queryParams clanlessQuery
 * @response ClanlessMeResponse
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
  const session = await auth.api.getSession({ headers: await headers() });
  const wg = wgIdentityFromEmail(session?.user?.email);
  const empty = {
    signed_in: Boolean(session?.user && wg),
    account_region: wg?.region ?? null,
    clan: null,
    results: [],
    total: 0,
  };
  if (!session?.user || !wg || wg.region !== region) {
    return jsonResponse(ClanlessMeResponse, empty, NO_STORE);
  }

  const { limit, metric, lang } = readRecruitmentQuery(req);
  try {
    const player = await readFinderPlayer(region, wg.accountId);
    const clan = player?.clanId
      ? await readFinderClan(region, player.clanId)
      : null;
    if (!clan) return jsonResponse(ClanlessMeResponse, empty, NO_STORE);
    const { results, total } = await findClanless(region, {
      metric,
      lang,
      clan,
      limit,
      daysWithoutClan: readDaysWithoutClan(req),
    });
    return jsonResponse(
      ClanlessMeResponse,
      {
        ...empty,
        clan: clanSubject(clan),
        results: await attachPlayerBadges(region, results.map(clanlessRow)),
        total,
      },
      NO_STORE,
    );
  } catch (err) {
    console.error(`[api/${region}/players/clanless/me] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
