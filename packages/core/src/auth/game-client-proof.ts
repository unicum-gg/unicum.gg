import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@unicum.gg/shared";
import { isRegion } from "@unicum.gg/wargaming";
import type { GameClientAccount } from "@unicum.gg/core/auth/game-client-account";

/**
 * A secret of our own, handed to a client that has already proven its account.
 *
 * The proof that works costs a round trip to Wargaming: the game mints a
 * one-shot JWT, we spend it at the clan gateway, and the gateway says whose it
 * is (`game-client-account.ts`). That is right for establishing WHO a client
 * is and wrong for repeating it on every upload: the game only mints one of
 * those tokens every ten seconds, through a single shared requester, so three
 * uploads reaching the garage together have to queue for them; and every
 * upload would put Wargaming between a player and their own data.
 *
 * So the account is proven once and remembered as a secret the client sends
 * back, which is exactly what a LINKED client already does. The difference is
 * only where the secret comes from: a linked client gets one when its player
 * signs in here, and this one is minted for a player who never will.
 *
 * SIGNED RATHER THAN STORED. A row would mean a table, a migration against a
 * production database and a lookup per upload, for a value that says one
 * thing: Wargaming told us, on this date, that this client plays on this
 * account. That statement fits in the secret itself, signed, so the server
 * needs to remember nothing at all and a reader of the database learns
 * nothing from it either.
 *
 * It names the caller's own account and nobody else's, like every other proof
 * on this path: a stolen one buys the thief the right to describe the account
 * it was already about.
 */

/**
 * How long a minted proof is honoured.
 *
 * A month, because the thing it stands for does not change: a Wargaming
 * account is not reassigned, and the client re-proves itself from the game
 * the moment this is refused. Short enough that rotating the signing key
 * clears every proof in the field within a month without anybody noticing.
 */
const LIFETIME_SECONDS = 30 * 24 * 60 * 60;

/**
 * What tells our secret from the link's.
 *
 * A link's secret is 64 hex characters and is looked up in the database; this
 * one is verified by its signature and never stored. Both arrive in the same
 * `Authorization: Bearer`, so the prefix is what lets the reader try the
 * right one first instead of a database round trip on every upload.
 */
const PREFIX = "u1";

/** The signing key, derived so this use can never be confused with auth's. */
function signingKey(): Buffer | null {
  const secret = env.BETTER_AUTH_SECRET;
  if (!secret) return null;
  return createHmac("sha256", secret).update("game-client-proof/v1").digest();
}

function sign(body: string, key: Buffer): string {
  return createHmac("sha256", key).update(body).digest("base64url");
}

/**
 * A secret for a client whose account Wargaming has just confirmed, or null
 * when this deployment has no signing key and cannot mint one.
 *
 * Null is not a failure the caller has to dress up: without a secret the
 * client keeps proving itself with a fresh JWT per upload, which is what it
 * did before this existed.
 */
export function mintClientProof(
  account: GameClientAccount,
  now = Date.now(),
): string | null {
  const key = signingKey();
  if (!key) return null;
  const claims = {
    r: account.region,
    a: account.accountId,
    e: Math.floor(now / 1000) + LIFETIME_SECONDS,
  };
  const body = `${PREFIX}.${Buffer.from(JSON.stringify(claims), "utf8").toString("base64url")}`;
  return `${body}.${sign(body, key)}`;
}

/** Whether a bearer secret is shaped like one of ours, before any work. */
export function looksLikeClientProof(secret: string): boolean {
  return secret.startsWith(`${PREFIX}.`);
}

/**
 * The account a minted secret names, or null when it names none any more.
 *
 * Null covers every way this can fail and deliberately does not say which:
 * a forged signature, a key that has been rotated and an expiry that has
 * passed all mean the same thing to the client, which is to prove itself
 * again from the game.
 */
export function readClientProof(
  secret: string,
  now = Date.now(),
): GameClientAccount | null {
  const key = signingKey();
  if (!key || !looksLikeClientProof(secret)) return null;
  const cut = secret.lastIndexOf(".");
  if (cut <= PREFIX.length) return null;
  const body = secret.slice(0, cut);
  const given = Buffer.from(secret.slice(cut + 1), "base64url");
  const expected = Buffer.from(sign(body, key), "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }
  try {
    const claims = JSON.parse(
      Buffer.from(body.slice(PREFIX.length + 1), "base64url").toString("utf8"),
    ) as { r?: unknown; a?: unknown; e?: unknown };
    if (typeof claims.e !== "number" || claims.e * 1000 <= now) return null;
    if (typeof claims.a !== "number" || claims.a <= 0) return null;
    if (typeof claims.r !== "string" || !isRegion(claims.r)) return null;
    return { region: claims.r, accountId: claims.a };
  } catch {
    return null;
  }
}
