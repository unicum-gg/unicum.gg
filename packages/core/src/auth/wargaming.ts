import * as z from "zod";
import type { BetterAuthPlugin } from "better-auth";
import { createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import {
  syncGarageInBackground,
  upsertWargamingUser,
  verifyWargamingLogin,
} from "@unicum.gg/core/auth/wargaming-login";
import {
  GAME_TOKEN_HASH,
  GameLinkResult,
  linkGameClient,
} from "@unicum.gg/core/game-link";
import { isRegion } from "@unicum.gg/wargaming";
import { wg } from "@unicum.gg/core/wargaming/client";
import {
  AUTH_REGION_COOKIE,
  AUTH_REGION_COOKIE_MAX_AGE,
  env,
  safePath,
} from "@unicum.gg/shared";

// The sign-in keeps the region and the post-login destination out of the
// `redirect_uri` and in a short-lived signed cookie instead, which doubles as
// the CSRF guard: the callback only proceeds when it can read back a cookie
// that we signed. WG appends its own params
// (status/access_token/account_id/nickname/expires_at) to the redirect_uri.
const STATE_COOKIE = "wargaming_state";

function appUrl(path: string): string {
  return path.startsWith("http") ? path : `${env.NEXT_PUBLIC_APP_URL}${path}`;
}

/**
 * The page the mod's in-garage link ends on, whatever happened to it.
 *
 * It is the only screen the player reads inside their garage, so every
 * ending names itself there rather than dropping them on the home page,
 * which the game's browser would meet a challenge on anyway.
 */
function gameLinkDone(state: string, name?: string | null): string {
  const url = new URL("/connect/done", env.NEXT_PUBLIC_APP_URL);
  url.searchParams.set("state", state);
  if (name) url.searchParams.set("name", name);
  return url.toString();
}

/**
 * Wargaming.net ID (OpenID) sign-in for Better Auth. WG isn't OAuth2/OIDC — its
 * `/wot/auth/login/` hands the `access_token` back on the callback redirect with
 * no code exchange — so this can't be a standard provider. Instead two custom
 * endpoints drive the redirect and, on return, mint a Better Auth session from
 * the token via `handleOAuthUserInfo` + `setSessionCookie`.
 */
export function wargaming(): BetterAuthPlugin {
  return {
    id: "wargaming",
    endpoints: {
      wargamingSignIn: createAuthEndpoint(
        "/sign-in/wargaming",
        {
          method: "GET",
          query: z.object({
            region: z.string(),
            callbackURL: z.string().optional(),
          }),
        },
        async (ctx) => {
          const { region } = ctx.query;
          if (!isRegion(region)) throw ctx.redirect(appUrl("/?auth=bad_region"));
          const callbackURL = safePath(ctx.query.callbackURL);
          // Anti-CSRF nonce. WG echoes back none of our params, but it appends
          // its response to the redirect_uri *path* untouched — so the nonce
          // rides in the path and is matched against the signed cookie on
          // return. An attacker can't forge the signed, HttpOnly cookie, so a
          // login can only ever complete in the browser that started it.
          const nonce = crypto.randomUUID();
          // No query string on the redirect_uri (WG rejects any); the nonce
          // travels as a path segment, region + destination in the cookie.
          const redirectUri = `${ctx.context.baseURL}/callback/wargaming/${nonce}`;
          const stateCookie = ctx.context.createAuthCookie(STATE_COOKIE, {
            maxAge: 600,
          });
          await ctx.setSignedCookie(
            stateCookie.name,
            JSON.stringify({ region, callbackURL, nonce }),
            ctx.context.secret,
            stateCookie.attributes,
          );
          // Resolve the OpenID URL server-side (`nofollow=1`) and send the
          // browser there. The browser must NOT hit `/wot/auth/login/` itself
          // (the old `loginUrl` approach): our WG apps are "Server" type, so
          // WG checks the caller's IP against the whitelist on that endpoint,
          // and any player outside it got 407 INVALID_IP_ADDRESS. The server's
          // IP is whitelisted; `skipRateLimit` keeps the click from queueing
          // behind background traffic (the 1-3s freeze that motivated the old
          // approach came from the shared limiter, not the WG round-trip).
          let location: string;
          try {
            ({ location } = await wg
              .region(region)
              .api.wot.auth.login({ redirectUri }, { skipRateLimit: true }));
          } catch {
            throw ctx.redirect(appUrl("/?auth=error"));
          }
          throw ctx.redirect(location);
        },
      ),
      wargamingCallback: createAuthEndpoint(
        "/callback/wargaming/:nonce",
        {
          method: "GET",
          // `account_id`, `nickname` and `expires_at` are also appended by WG
          // but are deliberately NOT declared here: they are unsigned and
          // therefore the caller's to choose, so both halves of the identity
          // are taken from the verified token below rather than from the URL
          // it arrived on. The nickname matters as much as the id: it is the
          // display name the community tank ratings, the supporter wall and
          // the video submissions print, so reading it here let anyone holding
          // a token of their own sign up under someone else's name.
          query: z.object({
            status: z.string().optional(),
            access_token: z.string().optional(),
          }),
        },
        async (ctx) => {
          const stateCookie = ctx.context.createAuthCookie(STATE_COOKIE);
          const raw = await ctx.getSignedCookie(
            stateCookie.name,
            ctx.context.secret,
          );
          // One-shot cookie: clear it regardless of how the callback resolves.
          ctx.setCookie(stateCookie.name, "", {
            ...stateCookie.attributes,
            maxAge: 0,
          });
          if (!raw) throw ctx.redirect(appUrl("/?auth=error"));
          let region: string;
          let callbackURL: string;
          let nonce: string;
          try {
            const parsed = JSON.parse(raw) as {
              region?: string;
              callbackURL?: string;
              nonce?: string;
            };
            region = parsed.region ?? "";
            callbackURL = safePath(parsed.callbackURL);
            nonce = parsed.nonce ?? "";
          } catch {
            throw ctx.redirect(appUrl("/?auth=error"));
          }
          // Login-CSRF guard: the nonce WG returned in the path must match the
          // one we signed into the cookie at sign-in. A forged completion won't
          // carry the victim's (unforgeable) cookie nonce, so it is rejected.
          if (!nonce || ctx.params.nonce !== nonce) {
            throw ctx.redirect(appUrl("/?auth=error"));
          }
          const { status, access_token } = ctx.query;
          if (!isRegion(region) || status !== "ok" || !access_token) {
            throw ctx.redirect(appUrl("/?auth=error"));
          }
          const verified = await verifyWargamingLogin(region, access_token);
          if (!verified) throw ctx.redirect(appUrl("/?auth=error"));
          const result = await upsertWargamingUser(ctx, region, verified);
          if (result.error || !result.data) {
            throw ctx.redirect(appUrl("/?auth=error"));
          }
          await setSessionCookie(ctx, result.data);
          syncGarageInBackground(region, verified);
          // Remember the region for the next login, now that WG has actually
          // authenticated it. Writing it when the player clicked a region in
          // the picker would record an attempt instead: someone who picks the
          // wrong portal, finds a login form their account does not exist
          // behind and backs out would leave a year-long cookie pointing at a
          // region they have no account on, which the server-side resume
          // points (`/api/connect/*`) then trust with no UI to correct them.
          ctx.setCookie(AUTH_REGION_COOKIE, region, {
            path: "/",
            maxAge: AUTH_REGION_COOKIE_MAX_AGE,
            sameSite: "lax",
          });
          throw ctx.redirect(appUrl(callbackURL));
        },
      ),

      /**
       * The same login, for the mod's in-garage account link.
       *
       * The game's own browser opens the domains Wargaming lists and
       * refuses every other, ours included, so the mod cannot start the
       * chain on our sign-in. It starts on Wargaming's, and
       * `wot/auth/login/` hands the browser back to us already holding a
       * token the player has just confirmed. Sending it through the sign-in
       * above instead asked Wargaming a second time, and their SSO cookie is
       * one-shot: the second trip could not be silent, so the player was
       * made to confirm twice for one click. This reads the token it was
       * handed.
       *
       * It mints NO session, on purpose. The cookie nonce that guards the
       * callback above from login-CSRF has nowhere to live here, because
       * the browser's first visit to our domain IS this callback. With no
       * session there is nothing for a forged call to plant: it would link
       * the caller's own client to the caller's own account, using a token
       * only that account could have produced. The window is a one-shot
       * surface that is read and closed, so it loses nothing by staying
       * signed out.
       */
      wargamingGameLink: createAuthEndpoint(
        "/callback/wargaming-game/:hash",
        {
          method: "GET",
          // `account_id` and `nickname` ride along from WG unsigned and are
          // deliberately not declared: identity comes from the verified
          // token (see `auth/wargaming-login`). `account` below is OUR own
          // parameter, the account the game client is logged in with.
          query: z.object({
            status: z.string().optional(),
            access_token: z.string().optional(),
            region: z.string().optional(),
            account: z.string().optional(),
          }),
        },
        async (ctx) => {
          const hash = ctx.params.hash ?? "";
          const region = ctx.query.region ?? "";
          const { status, access_token, account } = ctx.query;
          if (!GAME_TOKEN_HASH.test(hash) || !isRegion(region)) {
            throw ctx.redirect(gameLinkDone("error"));
          }
          if (status !== "ok" || !access_token) {
            throw ctx.redirect(gameLinkDone("error"));
          }
          const verified = await verifyWargamingLogin(region, access_token);
          if (!verified) throw ctx.redirect(gameLinkDone("error"));
          // The mod names the account the game is logged in with. A
          // mismatch means Wargaming answered for a different one, and
          // linking would tie this client to an account nobody is playing
          // on it.
          if (account && account !== String(verified.accountId)) {
            throw ctx.redirect(gameLinkDone("wrong-account", verified.name));
          }
          const result = await upsertWargamingUser(ctx, region, verified);
          if (result.error || !result.data) {
            throw ctx.redirect(gameLinkDone("error"));
          }
          // Finding the account mints a session on the way, which is what
          // the callback above hands to the browser. Nothing hands this
          // one to anybody, so it is dropped rather than left in the table
          // until it expires on its own.
          await ctx.context.internalAdapter.deleteSession(
            result.data.session.token,
          );
          const linked = await linkGameClient(hash, result.data.user.id);
          if (linked !== GameLinkResult.Linked) {
            throw ctx.redirect(gameLinkDone("taken"));
          }
          syncGarageInBackground(region, verified);
          throw ctx.redirect(gameLinkDone("linked", verified.name));
        },
      ),
    },
  };
}
