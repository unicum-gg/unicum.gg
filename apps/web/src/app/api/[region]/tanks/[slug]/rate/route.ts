import { headers } from "next/headers";
import { auth } from "@unicum.gg/core/auth";
import { getTankBySlug } from "@unicum.gg/core/wargaming/wot/tanks/resolve";
import { isRegion } from "@unicum.gg/wargaming";
import { wgIdentityFromEmail } from "@/lib/wg-session";
import { castTankRating } from "@/services/tanks/cast-rating";
import {
  tankRatingCastQuota,
  tooManyRatings,
} from "@/services/tanks/rating-quota";
import { TankRateBody } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * Rate a tank
 * @description Cast or revise this account's opinion of a vehicle. Requires a signed-in Wargaming account that has actually played the tank: the endpoint reads the caller's own record on it and refuses with 403 below the battle threshold, which is what makes this average worth more than a poll of whoever showed up. One opinion per account per tank, so sending again replaces the previous one rather than adding to it. The evidence the vote rests on (battles, win rate, damage, the account's rating) is copied onto it at the moment it is cast, and the client version is stamped, so an opinion stays attached to the tank it was formed on. A written opinion is queued for moderation and never published here; the stars count immediately. The vote is recorded under the caller's own region, whatever region the page was opened on. 401 when signed out, 403 when the record is too thin, 404 for an unknown tank.
 * @pathParams tankParams
 * @body TankRateBody
 * @response TankRateResponse
 * @tag Tanks
 * @openapi
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ region: string; slug: string }> },
) {
  const { region, slug } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }

  const session = await auth.api.getSession({ headers: await headers() });
  const wg = wgIdentityFromEmail(session?.user?.email);
  if (!session?.user || !wg) {
    return Response.json({ error: "unauthenticated" }, { status: 401 });
  }

  const quota = await tankRatingCastQuota(session.user.id);
  if (!quota.allowed) return tooManyRatings(quota);

  const parsed = TankRateBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }

  const tank = await getTankBySlug(region, decodeURIComponent(slug));
  if (!tank) return Response.json({ error: "not_found" }, { status: 404 });

  return castTankRating({
    tank,
    // The voter's own region, not the page's: their record lives there, and so
    // does the server the split will credit their vote to.
    account: wg,
    userId: session.user.id,
    nickname: session.user.name ?? String(wg.accountId),
    fields: parsed.data,
  });
}
