import { createRateLimiter, RATE_LIMIT_WINDOW_MS } from "@/services/rate-limit";

/**
 * One allowance per account for casting an opinion on a vehicle, whichever door
 * it came through.
 *
 * It lives here rather than beside a route because there are two of them now:
 * the public one the site's form posts to, and the game mod's
 * (`/api/game/tanks/{tankId}/rating`). A limiter per route would have given one
 * account two allowances, and what is being limited is not the row -- the
 * upsert keeps one per account and tank however many times it is called -- but
 * the stream of moderation cards a changed review posts into a channel a human
 * reads. That stream does not care which client wrote the text.
 *
 * Keyed by the Better Auth user id, which both doors establish before they get
 * this far: the public route from the session, the mod's from its account link.
 */
export const tankRatingLimiter = createRateLimiter({
  limit: 10,
  windowMs: RATE_LIMIT_WINDOW_MS,
});
