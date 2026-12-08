import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@unicum.gg/core/auth";
import {
  GAME_TOKEN_HASH,
  GameLinkResult,
  linkGameClient,
  wargamingAccountOf,
} from "@unicum.gg/core/game-link";
import {
  TWITCH_CHAT_SCOPE,
  TwitchChatAccess,
  twitchChatAccess,
} from "@unicum.gg/core/twitch/chat";
import { env } from "@unicum.gg/shared";
import { isRegion, Region } from "@unicum.gg/wargaming";
import ROUTES from "@/constants/routes";
import { gameSignInResponse } from "@/services/game/sign-in";

// Reads the session + may start the Twitch OAuth link, both per-request.
export const dynamic = "force-dynamic";

// A link only completes on a login made moments ago. The game mod opens this
// route in the player's browser and the sign-in below runs first, so its
// session is always fresh. A link someone else crafted and got a logged-in
// reader to open finds an older session, and has to go back through
// Wargaming's own confirmation screen first.
const FRESH_LOGIN_MS = 10 * 60_000;

/**
 * Resume point that links the World of Tanks mod to the signed-in account, then
 * chains into linking Twitch with the chat scope when that is still missing.
 * The path carries the SHA-256 of a secret only the mod holds (see
 * `@unicum.gg/core/game-link`); the mod polls `/api/game/me` with the secret to
 * learn when this has happened.
 *
 * Without a fresh session it signs in first (`services/game/sign-in`), with the
 * game's Wargaming web token from the URL fragment when there is one, so the
 * player types nothing. `?region=` names the Wargaming portal: the mod knows
 * which server the player is on. `?twitch=0` links the account alone, for the
 * mod's account card, and never goes on to Twitch.
 *
 * `?account=` is the Wargaming account id the game is logged in with: the
 * session must be that account's, or the browser still holds another one
 * (someone else's, or the player's other account) and the game would be
 * linked to it. A mismatch signs in again, with the game's token when the
 * fragment carries it, which can only sign in the game's own account; a second
 * mismatch (`&again=1`) gives up rather than loop.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ hash: string }> },
): Promise<Response> {
  // Every ending lands on the same page, and the page says which ending it
  // was. Until now they all redirected to the home page, so a player could
  // not tell a link that worked from one that was refused.
  //
  // `/connect/done` exactly, with no language prefix: the game's built-in
  // browser refuses our domain unless Cloudflare lets the path through, and
  // the rule that does matches `/connect/` by prefix. `/fr/connect/done`
  // would be challenged, and the sign-in would end on "Just a moment..."
  // inside the player's garage.
  function done(state: string, name?: string | null): Response {
    const url = new URL("/connect/done", env.NEXT_PUBLIC_APP_URL);
    url.searchParams.set("state", state);
    if (name) url.searchParams.set("name", name);
    return NextResponse.redirect(url);
  }
  const { hash } = await params;
  if (!GAME_TOKEN_HASH.test(hash)) return done("error");
  const query = new URL(req.url).searchParams;
  const withTwitch = query.get("twitch") !== "0";
  const asked = query.get("region") ?? "";
  const region = isRegion(asked) ? asked : Region.EU;
  const gameAccount = /^\d+$/.test(query.get("account") ?? "")
    ? `${region}-${query.get("account")}`
    : null;
  const again = query.get("again") === "1";

  function resume(retry: boolean): string {
    const next = new URLSearchParams({ region });
    if (!withTwitch) next.set("twitch", "0");
    if (gameAccount) next.set("account", gameAccount.slice(region.length + 1));
    if (retry) next.set("again", "1");
    return `/api/connect/game/${hash}?${next.toString()}`;
  }

  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  const fresh =
    session &&
    Date.now() - new Date(session.session.createdAt).getTime() <
      FRESH_LOGIN_MS;
  const wrongAccount =
    session?.user && gameAccount
      ? (await wargamingAccountOf(session.user.id)) !== gameAccount
      : false;
  if (wrongAccount && again) {
    return done("wrong-account", session?.user?.name);
  }
  if (!session?.user || !fresh || wrongAccount) {
    const callbackURL = resume(wrongAccount || again);
    return (
      (await gameSignInResponse(requestHeaders, region, callbackURL)) ??
      NextResponse.redirect(
        new URL(ROUTES.AUTH_SIGN_IN(region, callbackURL), env.NEXT_PUBLIC_APP_URL),
      )
    );
  }

  const linked = await linkGameClient(hash, session.user.id);
  if (linked !== GameLinkResult.Linked) return done("taken");

  if (
    !withTwitch ||
    (await twitchChatAccess(session.user.id)) === TwitchChatAccess.Ready
  ) {
    return done("linked", session.user.name);
  }

  // Link Twitch, or link it again to grant the chat scope: Better Auth updates
  // the existing account row with the new token and scopes. Same cookie
  // forwarding as `/api/connect/twitch`.
  let linkResponse: Response;
  try {
    linkResponse = await auth.api.linkSocialAccount({
      body: { provider: "twitch", callbackURL: "/", scopes: [TWITCH_CHAT_SCOPE] },
      headers: requestHeaders,
      asResponse: true,
    });
  } catch {
    return done("twitch", session.user.name);
  }
  const { url } = (await linkResponse.json().catch(() => ({}))) as {
    url?: string;
  };
  if (!url) return done("twitch", session.user.name);
  const res = NextResponse.redirect(url);
  const setCookies = (
    linkResponse.headers as Headers & { getSetCookie?: () => string[] }
  ).getSetCookie?.();
  for (const cookie of setCookies ?? []) {
    res.headers.append("set-cookie", cookie);
  }
  return res;
}
