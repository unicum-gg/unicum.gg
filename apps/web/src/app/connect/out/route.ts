import { NextResponse } from "next/server";
import { APP_IDENTITY, env } from "@unicum.gg/shared";

/**
 * The one address every link on `/connect/done` points at.
 *
 * That page is read in two places that could not be more different: an
 * ordinary browser, and the World of Tanks client's own embedded browser,
 * which opens the domains Wargaming lists and refuses every other. A link to
 * discord.gg is simply refused there, and a link to one of our own pages
 * lands on the challenge, since only `/connect/` is let through. Either way
 * the player would watch their garage fill with an error.
 *
 * So the mod watches for this one prefix and, when it sees it, opens the
 * player's OWN browser on the same address and stops the navigation inside
 * the game. The mod never has to know where any of these lead, which is the
 * point: a link can be added to the page without touching the mod.
 *
 * `to` names a destination rather than carrying one. A `?to=<url>` would be
 * an open redirect with our domain's name on it.
 */
const DESTINATIONS: Record<string, string> = {
  discord: APP_IDENTITY.DISCORD_INVITE_URL,
  support: "https://unicum.gg/support",
  // The door. Inside the game this is never followed: the mod sees the same
  // prefix, takes the window away and the player is back in their garage.
  // The window has no close button of its own any more, because the link is
  // not optional, so this is the only way out of it and it has to be a link
  // like the others rather than something the page can do by itself.
  //
  // Read in an ordinary browser -- the Twitch half of the link ends there --
  // there is no window to close, so it goes where a finished sign-in should.
  close: "https://unicum.gg/",
};

export const dynamic = "force-dynamic";

export function GET(req: Request): Response {
  const to = new URL(req.url).searchParams.get("to") ?? "";
  const destination = Object.prototype.hasOwnProperty.call(DESTINATIONS, to)
    ? DESTINATIONS[to]
    : null;
  if (!destination) {
    return NextResponse.redirect(
      new URL("/connect/done?state=error", env.NEXT_PUBLIC_APP_URL),
    );
  }
  return NextResponse.redirect(destination);
}
