import { createHash } from "node:crypto";
import {
  isRegion,
  WargamingApiError,
  WargamingHttpError,
  type Region,
} from "@unicum.gg/wargaming";
import { wg } from "@unicum.gg/core/wargaming/client";
import { cachedInRedis } from "@unicum.gg/core/redis";

/**
 * Which Wargaming account a game client is really playing on.
 *
 * The mod sends things about its own player that nobody else may send in their
 * name: how they have set their vehicles up, and whatever follows. A nickname
 * in the body would be a claim rather than a fact, and the value of this data
 * rests entirely on nobody being able to publish nonsense under a good
 * player's name, so the account has to be PROVEN on every upload.
 *
 * The proof the client can always give is its own WGNI web token, the one the
 * game mints for its shop and its portal. `wot/auth/prolongate` succeeds only
 * for a genuine token and echoes back the account id it is bound to, which is
 * the same check the site's own Wargaming sign-in makes. The token never
 * identifies anyone but its holder, so a stolen one buys the thief nothing
 * except the right to describe the account it already belongs to.
 *
 * This asks nothing of the player. It is deliberately NOT the account link,
 * which is a sign-in the player has to perform: most people running the mod
 * have never signed in here, and a feature that only worked for those who had
 * would describe the wrong half of the playerbase.
 */

/**
 * How long a verified token is trusted without asking Wargaming again.
 *
 * An hour rather than the token's own expiry, which runs to a fortnight: the
 * cache is here so a carousel sweep costs one WG call instead of one per
 * batch, not so a revoked token keeps working for two weeks. Wargaming's rate
 * limits are the reason the cache exists at all (a few thousand players
 * uploading on every garage entry would otherwise be a few thousand calls into
 * a budget the crons already share).
 */
const VERIFY_TTL_SECONDS = 3600;

/**
 * How long a refusal is remembered, against the hour a success gets.
 *
 * A client whose token expired mid-session gets a fresh one from the game and
 * must not be locked out for an hour by the answer about the old one.
 */
const REFUSAL_TTL_SECONDS = 60;

/** A Wargaming account a client proved it is playing on. */
export interface GameClientAccount {
  region: Region;
  accountId: number;
}

/**
 * What asking Wargaming about a client's token produced.
 *
 * A refusal carries Wargaming's own word for it rather than collapsing to
 * null, because the one thing a refused client cannot find out for itself is
 * why. Nothing in here describes anybody else: the token is the caller's, and
 * so is the verdict.
 */
export type GameTokenVerdict =
  | { account: GameClientAccount }
  | { refused: string };

/**
 * Wargaming's clan gateway, which is the one service that will say whether a
 * game client's credential is genuine.
 *
 * The region slugs are the gateway's own and match ours exactly (eu, na,
 * asia), the same host `husk` has been spending tokens against in production
 * since 2026-11-16.
 */
const GATEWAY = (region: Region) => `https://wgcg-${region}.wargaming.net/login/`;

/** How long the gateway is given to answer before a client is kept waiting. */
const GATEWAY_TIMEOUT_MS = 10_000;

/**
 * The account a game JWT is about, read out of its payload.
 *
 * Read, not trusted: the payload is `{Time, Token1, AccountID}` and the
 * signature is HS256, so nothing here can check it. What makes the account id
 * a fact is the gateway accepting the token a moment later; this is only how
 * the id is spelled out of it once it has.
 */
function accountIdOf(jwt: string): number | null {
  const payload = jwt.split(".")[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { AccountID?: unknown };
    return typeof claims.AccountID === "number" && claims.AccountID > 0
      ? claims.AccountID
      : null;
  } catch {
    return null;
  }
}

/**
 * Who the game's own JWT belongs to, proven by spending it at the gateway.
 *
 * This is the proof that works, and the reason the other one never did. The
 * client can mint five kinds of token (`constants.TOKEN_TYPE`); the uploads
 * used to send `WGNI`, whose value is one half of a pair the game hands a
 * BROWSER to sign in with (`/id/signin/token/`, seven digits, measured on a
 * live client on 2026-11-30). Asking `wot/auth/prolongate` about that half is
 * asking the wrong API about the wrong object, and Wargaming answered
 * `INVALID_ACCESS_TOKEN` every single time, for every player who had not
 * signed in here: the whole unlinked half of the playerbase, since the day
 * the uploads were written.
 *
 * `WGNI_JWT` (type 5) is the other one, the form the clan gateway's `/login/`
 * takes under `Authorization: JWT`. Its HS256 signature is Wargaming's to
 * check, not ours, so the proof is the gateway's 200: it answers with a
 * session and an access token, and it only does that for a genuine token
 * whose account matches. Measured end to end on a live client the same day.
 *
 * NOT cached, and that is deliberate: the token is one-shot and stale within
 * seconds (a JWT spent four minutes after minting earned a 403, the same one
 * spent in 0.3s earned a 200), so there is nothing a cache could ever serve
 * twice.
 */
export async function verifyGameJwt(
  region: string,
  jwt: string,
): Promise<GameTokenVerdict> {
  if (!isRegion(region)) return { refused: "bad_region" };
  if (!jwt) return { refused: "no_token" };
  const accountId = accountIdOf(jwt);
  if (!accountId) return { refused: "jwt_unreadable" };
  let answer: Response;
  try {
    answer = await fetch(GATEWAY(region), {
      headers: { Authorization: `JWT ${jwt}`, Accept: "application/json" },
      signal: AbortSignal.timeout(GATEWAY_TIMEOUT_MS),
    });
  } catch {
    return { refused: "wgcg_unreachable" };
  }
  // 403 is what a token spent too late looks like, which is a statement about
  // the client's timing rather than about the player, and the next upload
  // carries a fresh one.
  if (!answer.ok) return { refused: `wgcg_http:${answer.status}` };
  return { account: { region, accountId } };
}

/** Wargaming's own word for a refusal, or ours when it never answered. */
function refusalOf(err: unknown): string {
  // The code is the whole point of keeping this. `INVALID_ACCESS_TOKEN` says
  // the token is not one this application may read, which is a different
  // thing from a token that has expired, and both are different from
  // Wargaming being down.
  if (err instanceof WargamingApiError) return `wg:${err.code}`;
  if (err instanceof WargamingHttpError) return `wg_http:${err.status}`;
  return "wg_unreachable";
}

/**
 * Who Wargaming says a client's WGNI token belongs to, or why it would not say.
 *
 * The token is never used as a cache key: it is a live credential, and Redis
 * here is shared with the ISR page cache. Its SHA-256 identifies it just as
 * well and is worthless to anyone who reads the store.
 */
export async function verifyGameToken(
  region: string,
  token: string,
): Promise<GameTokenVerdict> {
  if (!isRegion(region)) return { refused: "bad_region" };
  if (!token) return { refused: "no_token" };
  const digest = createHash("sha256").update(token, "utf8").digest("hex");
  // `v2` because the stored shape changed: v1 kept a bare account id or null,
  // and a reader of this shape cannot tell which of the two it is holding.
  return cachedInRedis<GameTokenVerdict>(
    `game-token:v2:${region}:${digest}`,
    (verdict) =>
      "account" in verdict ? VERIFY_TTL_SECONDS : REFUSAL_TTL_SECONDS,
    async () => {
      // Skip the shared limiter for the same reason the sign-in callback does:
      // a player's client is waiting on this, and it must not queue behind the
      // crons' background traffic.
      try {
        const verified = await wg
          .region(region)
          .api.wot.auth.prolongate(
            { accessToken: token },
            { skipRateLimit: true },
          );
        return { account: { region, accountId: verified.account_id } };
      } catch (err) {
        return { refused: refusalOf(err) };
      }
    },
  );
}
