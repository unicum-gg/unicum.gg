import { getOwnTankRating } from "@unicum.gg/core/tanks/ratings-board";
import { getRatingEligibility } from "@unicum.gg/core/tanks/ratings-eligibility";
import { reviewsEnabled } from "@unicum.gg/core/community/reviews-open";
import { getTankBySlug } from "@unicum.gg/core/wargaming/wot/tanks/resolve";
import {
  MAX_REVIEW_LENGTH,
  MIN_BATTLES_TO_RATE,
  MIN_REVIEW_LENGTH,
  TankRatingAxis,
} from "@unicum.gg/shared";
import { TankRateBody } from "@/app/api/[region]/tanks/[slug]/rate/schema.api";
import { notAuthenticated } from "@/services/game/proven-account";
import { ratingVoter } from "@/services/game/rating-voter";
import { castTankRating } from "@/services/tanks/cast-rating";
import {
  tankRatingCastQuota,
  tankRatingReadQuota,
  tooManyRatings,
} from "@/services/tanks/rating-quota";

export const dynamic = "force-dynamic";

/** One player's own state, which no shared cache may ever hold. */
const NO_STORE = { headers: { "cache-control": "private, no-store" } };

/** What a review may be, so the panel in the garage counts to the same numbers
 * the server will measure against. */
const REVIEW_LENGTH = { min: MIN_REVIEW_LENGTH, max: MAX_REVIEW_LENGTH };

/** The vehicle named in the path, or null when that segment is not a tankId.
 *
 * `tankId` is the client's compact descriptor, the same integer the loadouts
 * upload is keyed by, and the catalogue resolves it like a numeric slug. It is
 * in the path and not in a query string or a body because that is where this
 * API puts the thing a route is about, `game/battles/{id}/replay` included:
 * the client having no slug to offer is a reason to key by the id, never a
 * reason to leave the id out of the path.
 */
function askedTank(tankId: string): number | null {
  const asked = Number(tankId);
  return Number.isSafeInteger(asked) && asked > 0 ? asked : null;
}

type TankParams = { params: Promise<{ tankId: string }> };

/**
 * What the mod needs to draw its rating panel for one vehicle: whether this
 * client may rate it, on what record, and what it already said.
 *
 * The game twin of `GET /{region}/tanks/{slug}/ratings/me`, which cannot serve
 * the mod: that one reads a browser session, and a client has none.
 *
 * **An unlinked client is answered 200, not 401.** The mod treats anything but
 * a 200 as "no answer at all" and retries it, which is the rule that keeps a
 * timeout from being cached as a verdict. So "you have not linked your
 * unicum.gg account" has to arrive as an answer, or the panel could not tell it
 * apart from the site being unreachable and would offer a retry where it should
 * offer the one-click link the garage's account card already carries.
 *
 * Not part of the public API, like the other `/api/game` routes: its only
 * caller is the mod, with the secret its link was made for.
 */
export async function GET(
  req: Request,
  { params }: TankParams,
): Promise<Response> {
  const asked = askedTank((await params).tankId);
  if (asked === null) {
    return Response.json({ error: "invalid_tank" }, { status: 400 });
  }

  const who = await ratingVoter(req);
  if ("refusal" in who) {
    return Response.json(
      {
        linked: false,
        reason: who.refusal,
        required: MIN_BATTLES_TO_RATE,
        reviewsOpen: reviewsEnabled(),
        reviewLength: REVIEW_LENGTH,
      },
      NO_STORE,
    );
  }
  const { voter } = who;

  // Bounded like every other route under `/api/game`, reads included: this one
  // costs two queries and a catalogue lookup, and the 429 is a non-answer the
  // mod backs off from rather than a verdict it caches.
  const quota = await tankRatingReadQuota(voter.userId);
  if (!quota.allowed) return tooManyRatings(quota);

  const tank = await getTankBySlug(voter.account.region, String(asked));
  if (!tank) return Response.json({ error: "not_found" }, { status: 404 });

  const [eligibility, own] = await Promise.all([
    getRatingEligibility(
      voter.account.region,
      voter.account.accountId,
      tank.tankId,
    ),
    getOwnTankRating(tank.tankId, voter.userId),
  ]);

  return Response.json(
    {
      linked: true,
      nickname: voter.nickname,
      votingRegion: voter.account.region,
      tankId: tank.tankId,
      slug: tank.slug,
      name: tank.meta.name,
      eligible: eligibility.eligible,
      block: eligibility.block,
      required: eligibility.required,
      // The evidence the vote will be signed with, so the panel can show the
      // player what their opinion carries rather than claim it anonymously.
      record: eligibility.record,
      player: eligibility.player,
      rating: own && {
        overall: own.overall,
        fun: own.fun,
        axes: Object.entries(own.detail).map(([axis, value]) => ({
          axis: axis as TankRatingAxis,
          value,
        })),
        review: own.review,
        reviewStatus: own.reviewStatus,
        anonymous: own.anonymous,
        battles: own.battles,
        gameVersion: own.gameVersion,
        updatedAt: own.updatedAt,
      },
      reviewsOpen: reviewsEnabled(),
      reviewLength: REVIEW_LENGTH,
    },
    NO_STORE,
  );
}

/**
 * Cast or revise this client's opinion of a vehicle, from the game.
 *
 * Everything after the caller is established is `castTankRating`, which the
 * site's own form goes through too: same axes, same refusals by the same names,
 * same pages dropped from the cache. The body is `TankRateBody` itself, not a
 * variant of it, so the garage and the website cannot drift on what a star is
 * or how long a written opinion may be. The refusals keep their HTTP codes here
 * rather than becoming a 200 with a flag, unlike the GET above: a 400 or a 403
 * on a POST is the answer, and the mod reads the body to say which.
 *
 * Writing needs the account LINK, not merely a proven Wargaming account: a
 * rating row is unique per (tank, site user) and the moderation queue hangs its
 * verdict on that user. See `ratingVoter`.
 */
export async function POST(
  req: Request,
  { params }: TankParams,
): Promise<Response> {
  const asked = askedTank((await params).tankId);
  if (asked === null) {
    return Response.json({ error: "invalid_tank" }, { status: 400 });
  }

  const who = await ratingVoter(req);
  // The shape every `/api/game` route refuses with, so the mod reads one
  // answer: `{error: "not_authenticated", reason}`, the reason being what the
  // caller can act on.
  if ("refusal" in who) return notAuthenticated(who.refusal);
  const { voter } = who;

  const quota = await tankRatingCastQuota(voter.userId);
  if (!quota.allowed) return tooManyRatings(quota);

  const parsed = TankRateBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    // Which field, as the loadouts upload answers: the mod writes this line
    // into the game log, and `invalid_body` on its own sends a reader to a
    // schema in another repository.
    return Response.json(
      {
        error: "invalid_body",
        issues: parsed.error.issues.slice(0, 8).map((issue) => ({
          path: issue.path.join("."),
          code: issue.code,
        })),
      },
      { status: 400 },
    );
  }

  const tank = await getTankBySlug(voter.account.region, String(asked));
  if (!tank) return Response.json({ error: "not_found" }, { status: 404 });

  return castTankRating({
    tank,
    account: voter.account,
    userId: voter.userId,
    nickname: voter.nickname,
    fields: parsed.data,
  });
}
