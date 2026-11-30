import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@unicum.gg/core/auth";
import { discordLinkEnabled } from "@unicum.gg/core/discord";
import { getDiscordUserId } from "@unicum.gg/core/discord/supporter-role";
import { notificationsOf } from "@unicum.gg/core/notifications";

// Per-session state; not cacheable.
export const dynamic = "force-dynamic";

/**
 * What the bell in the top bar reads: the account's newest notifications, how
 * many are unread, and whether its Discord is linked.
 *
 * Internal like `/api/account/me` beside it: every field is about one session,
 * so there is nothing here an external caller could ask for.
 *
 * `discordLinked` rides along because the bell is where a reader is told the
 * same news could reach them on Discord: a notification that only waits for
 * them to come back is the weaker half, and linking is one click from here.
 */
export async function GET(): Promise<Response> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "not_logged_in" }, { status: 401 });
  }
  const [{ items, unread }, discordUserId] = await Promise.all([
    notificationsOf(session.user.id),
    getDiscordUserId(session.user.id),
  ]);
  return NextResponse.json(
    {
      items,
      unread,
      discordAvailable: discordLinkEnabled(),
      discordLinked: discordUserId !== null,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
