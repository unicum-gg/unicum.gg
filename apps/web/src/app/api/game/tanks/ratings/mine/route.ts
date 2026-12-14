import { listOwnRatings } from "@unicum.gg/core/tanks/ratings-board";
import { MIN_BATTLES_TO_RATE } from "@unicum.gg/shared";
import { ratingVoter } from "@/services/game/rating-voter";

export const dynamic = "force-dynamic";

/**
 * Every vehicle this client's account has already rated.
 *
 * The game twin of `GET /{region}/ratings/mine`, and the mod asks it for one
 * reason: to know which tank NOT to ask about. The garage marks a vehicle the
 * player plays and has never judged, and the post-battle prompt only appears
 * for one, so without this list the mod would either pester a player about a
 * tank they rated last week or ask the server once per vehicle in a carousel.
 *
 * One query, keyed by the site user the link names, so it needs the same link
 * the POST does; an unlinked client is answered 200 with `linked: false` for
 * the reason the rating GET gives. Not part of the public API.
 */
export async function GET(req: Request): Promise<Response> {
  const noStore = { headers: { "cache-control": "private, no-store" } };
  const who = await ratingVoter(req);
  if ("refusal" in who) {
    return Response.json(
      { linked: false, reason: who.refusal, required: MIN_BATTLES_TO_RATE, ratings: [] },
      noStore,
    );
  }
  const ratings = await listOwnRatings(who.voter.userId);
  return Response.json(
    { linked: true, required: MIN_BATTLES_TO_RATE, ratings },
    noStore,
  );
}
