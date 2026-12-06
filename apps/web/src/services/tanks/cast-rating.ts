import { revalidatePath } from "next/cache";
import type { z } from "zod";
import {
  submitTankRating,
  SubmitRatingOutcome,
} from "@unicum.gg/core/tanks/ratings";
import { getDiscordUserId } from "@unicum.gg/core/discord/supporter-role";
import type { TankIdentity } from "@unicum.gg/core/wargaming/wot/tanks/resolve";
import {
  MAX_REVIEW_LENGTH,
  MIN_REVIEW_LENGTH,
  RegionCapability,
  regionsWith,
  ReviewOutcome,
  TankRatingAxis,
  type WgIdentity,
} from "@unicum.gg/shared";
import { jsonResponse } from "@/services/openapi/json-response";
import ROUTES from "@/constants/routes";
import {
  TankRateBody,
  TankRateResponse,
} from "@/app/api/[region]/tanks/[slug]/rate/schema.api";

/** The stars, the axes and the written half, as both doors parse them. */
export type TankRateFields = z.infer<typeof TankRateBody>;

/**
 * Save an opinion and answer it, for whichever door it arrived through.
 *
 * There are two: the site's form posts to `/{region}/tanks/{slug}/rate` with a
 * browser session, and the game mod to `/api/game/tanks/{tankId}/rating` with
 * its account link. What they must agree on is everything after the caller has
 * been established -- which axes exist, which pages a saved vote drops from the
 * cache, and what each refusal is called -- because a player who rates a tank
 * in the garage and then opens the same tank on the site has to be told the
 * same story about it. Two copies of this switch would have drifted at the
 * first new outcome.
 *
 * What stays with each route is only what is genuinely theirs: how the caller is
 * proven, and where the vehicle came from.
 */
export async function castTankRating({
  tank,
  account,
  userId,
  nickname,
  fields,
}: {
  tank: TankIdentity;
  /** The voter's own server, never the one the request was addressed to: their
   * record lives there and their vote is credited to it. */
  account: WgIdentity;
  userId: string;
  nickname: string;
  fields: TankRateFields;
}): Promise<Response> {
  const detail: Partial<Record<TankRatingAxis, number>> = {};
  const put = (axis: TankRatingAxis, value: number | null | undefined) => {
    if (value != null) detail[axis] = value;
  };
  put(TankRatingAxis.Firepower, fields.firepower);
  put(TankRatingAxis.Armour, fields.armour);
  put(TankRatingAxis.Mobility, fields.mobility);
  put(TankRatingAxis.GunHandling, fields.gunHandling);
  put(TankRatingAxis.Concealment, fields.concealment);
  put(TankRatingAxis.BeginnerFriendliness, fields.beginnerFriendliness);
  put(TankRatingAxis.Versatility, fields.versatility);

  const result = await submitTankRating({
    tankId: tank.tankId,
    tankName: tank.meta.name,
    tankSlug: tank.slug,
    region: account.region,
    accountId: account.accountId,
    userId,
    nickname,
    overall: fields.overall,
    fun: fields.fun,
    detail,
    // Passed through exactly as it arrived. `undefined` (the field absent)
    // means "leave the text alone" and `null` means "withdraw it", and the
    // difference is the whole contract of an edit: collapsing them here would
    // let a caller sending only new stars destroy a published review.
    review: fields.review,
    // Same three-state contract as the text above, for the same reason: absent
    // leaves the choice alone, so a caller sending only new stars cannot put a
    // name back on a review that was published without one.
    anonymous: fields.anonymous,
  });

  switch (result.outcome) {
    case SubmitRatingOutcome.Saved:
      // The community tab is served from cache, so a vote would otherwise wait
      // out the revalidation window before showing in its own histogram. Tanks
      // are the same on every region and the votes are global, so all three
      // copies of the page are dropped.
      for (const r of regionsWith(RegionCapability.Encyclopedia)) {
        revalidatePath(`${ROUTES.TANK(r, tank.slug)}/community`);
        revalidatePath(ROUTES.TANK(r, tank.slug));
      }
      return jsonResponse(
        TankRateResponse,
        {
          ok: true,
          review: result.review ?? ReviewOutcome.None,
          // One indexed read on a path that has just written a row. The real
          // state, always: `review` above says whether a verdict is coming,
          // and the form reads both.
          discordLinked: !!(await getDiscordUserId(userId)),
        },
        { headers: { "cache-control": "no-store" } },
      );
    case SubmitRatingOutcome.ReviewLength:
      // Its own answer rather than a generic invalid body: the form can turn
      // this into "a few more words" and nothing else.
      return Response.json(
        {
          error: "review_length",
          min: MIN_REVIEW_LENGTH,
          max: MAX_REVIEW_LENGTH,
        },
        { status: 400 },
      );
    case SubmitRatingOutcome.NotEligible:
      return Response.json(
        {
          error: "not_eligible",
          block: result.eligibility?.block ?? null,
          required: result.eligibility?.required ?? 0,
          battles: result.eligibility?.record?.battles ?? null,
        },
        { status: 403 },
      );
    default:
      return Response.json({ error: "invalid_body" }, { status: 400 });
  }
}
