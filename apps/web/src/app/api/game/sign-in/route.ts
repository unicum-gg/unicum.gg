import { headers } from "next/headers";
import { GAME_TOKEN_HASH } from "@unicum.gg/core/game-link";
import { consumeQuota } from "@unicum.gg/core/lib/request-quota";
import { isApiCallable, wg } from "@unicum.gg/core/wargaming/client";
import { env } from "@unicum.gg/shared";
import { isRegion } from "@unicum.gg/wargaming";

// Calls Wargaming per request, and reads the caller's address for its quota.
export const dynamic = "force-dynamic";

/**
 * What one address may ask for in an hour.
 *
 * A player links once and keeps the link for good, so a handful covers a
 * retry, a second account and a reinstall on the same line. The ceiling is
 * there because every call spends one request of our Wargaming budget, and
 * this route is open by necessity: the mod has nothing to authenticate with
 * until the link it is asking for exists.
 */
const QUOTA = { limit: 20, windowSeconds: 3600 };

/**
 * Where the game mod asks for Wargaming's sign-in address.
 *
 * `/wot/auth/login/` cannot be called from the player's machine. Our
 * Wargaming applications are "Server" type, so Wargaming checks the caller's
 * IP against the five addresses registered for the application, and a player
 * outside that list gets `407 INVALID_IP_ADDRESS` with their own IP quoted
 * back at them. The site learned this on its own sign-in and resolves the
 * OpenID URL server-side ever since (`auth/wargaming.ts`, and the warning on
 * `AuthResource.loginUrl`); the mod composed the URL in Python and shipped
 * the bug to every player whose address is not one of ours.
 *
 * So the mod asks here instead. We call Wargaming from a whitelisted address,
 * with `nofollow=1`, and hand back the `eu.wargaming.net/id/openid/...` URL
 * their answer names. The game's own browser accepts it, because it is a
 * Wargaming domain and that browser refuses ours.
 *
 * The callback is composed HERE rather than taken from the caller. A
 * `redirect_uri` this route accepted from anybody would turn it into a way to
 * have Wargaming deliver an access token to an address of the caller's
 * choosing. All it takes is the hash of the mod's secret (the callback is
 * what claims it: `@unicum.gg/core/game-link`), the region, and the account
 * the client is logged in with.
 *
 * Not part of the public API: its only caller is the mod, and the answer
 * names nothing but Wargaming's own address.
 *
 * The realms, measured on 2026-12-14. EU, NA and ASIA answer with an
 * `<realm>.wargaming.net/id/openid/` address. RU is refused by `isRegion`
 * before anything is spent on it, being no realm of ours. CN answers, and
 * answers with `wgn.wggames.cn`, which is Wargaming's portal there but not a
 * `wargaming.net` domain: the mod refuses an address that is not on
 * `wargaming.net` (`proof.read_sign_in`) and its own hop 1 is built on that
 * domain too, so the game's window is an EU/NA/ASIA affair and a Chinese
 * client would take the player's own browser. It never asks for this realm
 * anyway: the mod reads an unknown realm as EU (`config.region_of`).
 */
export async function GET(req: Request): Promise<Response> {
  const query = new URL(req.url).searchParams;
  const hash = query.get("hash") ?? "";
  const region = query.get("region") ?? "";
  const account = query.get("account") ?? "";
  if (!GAME_TOKEN_HASH.test(hash) || !isRegion(region)) {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  if (account && !/^\d+$/.test(account)) {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  // A realm we hold no application for cannot be asked at all, and asking
  // anyway would spend a quota slot and a Wargaming request to be told so.
  if (!isApiCallable(region)) {
    return Response.json({ error: "realm_unavailable" }, { status: 503 });
  }

  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const quota = await consumeQuota(`game-sign-in:${ip}`, QUOTA);
  if (!quota.allowed) {
    return Response.json(
      { error: "too_many_requests" },
      { status: 429, headers: { "retry-after": String(quota.resetSeconds) } },
    );
  }

  const back = new URL(
    `/api/auth/callback/wargaming-game/${hash}`,
    env.NEXT_PUBLIC_APP_URL,
  );
  back.searchParams.set("region", region);
  if (account) back.searchParams.set("account", account);

  let location: string;
  try {
    // `skipRateLimit`, as on the site's own sign-in: a player has clicked and
    // is watching a blank window, so this must not queue behind the
    // background pipeline's traffic.
    ({ location } = await wg
      .region(region)
      .api.wot.auth.login({ redirectUri: back.toString() }, { skipRateLimit: true }));
  } catch {
    return Response.json({ error: "wargaming_unavailable" }, { status: 502 });
  }

  return Response.json(
    { url: location },
    { headers: { "cache-control": "no-store" } },
  );
}
