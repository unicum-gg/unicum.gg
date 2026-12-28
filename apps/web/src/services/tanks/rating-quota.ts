import {
  consumeQuota,
  type QuotaVerdict,
} from "@unicum.gg/core/lib/request-quota";

/**
 * One allowance per account for casting an opinion on a vehicle, whichever
 * door it came through.
 *
 * It lives here rather than beside a route because there are two of them: the
 * public one the site's form posts to, and the game mod's
 * (`/api/game/tanks/{tankId}/rating`). A limit per route would have given one
 * account two allowances, and what is being limited is not the row -- the
 * upsert keeps one per account and tank however many times it is called -- but
 * the stream of moderation cards a changed review posts into a channel a human
 * reads. That stream does not care which client wrote the text.
 *
 * Keyed by the Better Auth user id, which both doors establish before they get
 * this far: the public route from the session, the mod's from its account link.
 *
 * On `consumeQuota` rather than the in-process `createRateLimiter` the other
 * browser-facing routes use, because a shared allowance that is per instance is
 * not shared: one door is served by whichever instance takes the request, and
 * the limit has to be the same count for both. It fails open, like every other
 * quota here.
 */
const CAST_QUOTA = { limit: 30, windowSeconds: 3600 };

/**
 * What the panel reads before it can draw: generous, because it is a read.
 *
 * The mod asks once per opening of the form and once more when a vote it was
 * holding settles, so a player who opens it on ten tanks in an evening costs a
 * few dozen calls. The bound is here because the read is not free -- the
 * eligibility and the account's own row are two queries and a catalogue lookup
 * -- and because no route under `/api/game` should be able to loop against the
 * database unbounded, which is what every other one of them already says.
 */
const READ_QUOTA = { limit: 120, windowSeconds: 3600 };

/** Count one cast against this account's allowance. */
export function tankRatingCastQuota(userId: string): Promise<QuotaVerdict> {
  return consumeQuota(`tank-rating:${userId}`, CAST_QUOTA);
}

/** Count one read of what this account may say about a tank. */
export function tankRatingReadQuota(userId: string): Promise<QuotaVerdict> {
  return consumeQuota(`tank-rating-read:${userId}`, READ_QUOTA);
}

/** The 429 both doors answer with, with the wait the window has left. */
export function tooManyRatings(quota: QuotaVerdict): Response {
  return Response.json(
    { error: "rate_limited" },
    { status: 429, headers: { "retry-after": String(quota.resetSeconds) } },
  );
}
