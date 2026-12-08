import { handleOAuthUserInfo } from "better-auth/oauth2";
import { resolveVerifiedNickname } from "@unicum.gg/core/auth/wargaming-nickname";
import { syncPlayerGarage } from "@unicum.gg/core/players/garage";
import { wg } from "@unicum.gg/core/wargaming/client";
import type { Region } from "@unicum.gg/wargaming";

/**
 * Turning a Wargaming `access_token` into one of our accounts.
 *
 * Two surfaces arrive holding one: the browser callback a sign-in on the site
 * ends on, and the game mod's in-garage link, which reaches Wargaming through
 * the client's own browser and comes back by a different door. They agree on
 * everything that matters -- how a token is checked, whose account it names,
 * what is written down -- so that lives here and neither can drift from the
 * other.
 */

/** Better Auth's provider id for the rows holding a Wargaming account. */
export const WARGAMING_PROVIDER_ID = "wargaming";

/**
 * WG accounts are per-region and an account_id only collides across regions,
 * so both the Better Auth user id and the linked account are keyed
 * `<region>-<id>`.
 */
export function wargamingUid(region: Region, accountId: number): string {
  return `${region}-${accountId}`;
}

/**
 * WG never returns an email, so we synthesise a stable, non-routable one and
 * mark it verified: the identity is asserted by WG's own login, not by a
 * message sent to an address.
 */
export function synthEmail(region: Region, accountId: number): string {
  return `${accountId}@${region}.wargaming.local`;
}

/** A login WG has confirmed, as opposed to one the URL merely claims. */
export type VerifiedWargamingLogin = {
  accountId: number;
  /** `<region>-<account_id>`. */
  uid: string;
  /**
   * The nickname, from the account id WG just confirmed the token is bound
   * to. Null when neither WG nor our own table could name it, and the URL's
   * own `nickname` is never the fallback for that.
   */
  name: string | null;
  /** A fresh token, the one `prolongate` minted rather than the one sent in. */
  accessToken: string;
  expiresAt: Date;
};

/**
 * Check a token with WG and read the identity out of WG's answer.
 *
 * WG hands `access_token`/`account_id`/`nickname` back as PLAIN, unsigned
 * query params (it isn't OIDC, nothing is signed), so trusting the URL would
 * let anyone forge a callback and take over any account. `prolongate` only
 * succeeds for a genuine token and echoes back the account_id it is actually
 * bound to, plus a fresh token and expiry, so identity comes from THIS
 * response and a rejected token drops the login.
 *
 * The shared rate limiter is skipped on purpose: this check is interactive,
 * with a player sitting on a redirect, and must not queue behind the crons'
 * background traffic.
 */
export async function verifyWargamingLogin(
  region: Region,
  accessToken: string,
): Promise<VerifiedWargamingLogin | null> {
  const verified = await wg
    .region(region)
    .api.wot.auth.prolongate({ accessToken }, { skipRateLimit: true })
    .catch(() => null);
  if (!verified) return null;
  return {
    accountId: verified.account_id,
    uid: wargamingUid(region, verified.account_id),
    name: await resolveVerifiedNickname(region, verified.account_id),
    accessToken: verified.access_token,
    expiresAt: new Date(verified.expires_at * 1000),
  };
}

/** Whatever `handleOAuthUserInfo` is handed, so callers pass their own ctx. */
type OAuthContext = Parameters<typeof handleOAuthUserInfo>[0];

/**
 * Find or create the account this verified login names, and store its token.
 *
 * `overrideUserInfo` is gated on a resolved name: Better Auth writes `name`
 * only at signup unless told otherwise, so without it a player who renames in
 * the game keeps the name they signed up under for good, and with it
 * ungated a WG blip would overwrite a good stored name with the placeholder
 * below.
 */
export async function upsertWargamingUser(
  ctx: OAuthContext,
  region: Region,
  verified: VerifiedWargamingLogin,
): ReturnType<typeof handleOAuthUserInfo> {
  return handleOAuthUserInfo(ctx, {
    userInfo: {
      id: verified.uid,
      email: synthEmail(region, verified.accountId),
      name: verified.name ?? `Player ${verified.accountId}`,
      emailVerified: true,
    },
    overrideUserInfo: verified.name !== null,
    account: {
      providerId: WARGAMING_PROVIDER_ID,
      accountId: verified.uid,
      accessToken: verified.accessToken,
      accessTokenExpiresAt: verified.expiresAt,
    },
    disableSignUp: false,
  });
}

/**
 * Read the garage with the token WG just confirmed, which is the one moment we
 * are certain to hold a live one.
 *
 * Deliberately not awaited: this is a per-vehicle WG call whose retry budget
 * runs to minutes, and the player is sitting on a redirect. A failure costs
 * nothing (the profile keeps saying the garage is unverified) and the nightly
 * pass picks the account up anyway.
 */
export function syncGarageInBackground(
  region: Region,
  verified: VerifiedWargamingLogin,
): void {
  void syncPlayerGarage({
    region,
    accountId: verified.accountId,
    accessToken: verified.accessToken,
  }).catch((err) => {
    console.error("[auth.wargaming] garage sync failed:", err);
  });
}
