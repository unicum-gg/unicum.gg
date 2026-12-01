import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { parseSpokenLanguages, wgIdentityFromAccountKey } from "@unicum.gg/shared";
import { auth } from "@unicum.gg/core/auth";
import { wargamingAccountOf } from "@unicum.gg/core/game-link";
import { setSpokenLanguages } from "@unicum.gg/core/languages/spoken";
import { isSupporter } from "@unicum.gg/core/subscription";
import { revalidatePlayerProfile } from "@/services/players/revalidate";

export const dynamic = "force-dynamic";

/**
 * Save the languages the signed-in player says they speak, added to the ones
 * inferred from their clan history everywhere a player's languages are shown.
 * Body: `{ languages: string[] }`, empty to clear. 401 if not signed in, 403 if
 * not a supporter, 400 for an unknown code or more than `MAX_SPOKEN_LANGUAGES`.
 *
 * A supporter's option, and unlike the name style it is refused rather than
 * stored for later: what it changes is which boards a player appears on, so it
 * is not something to try before paying the way a colour is. Internal, like
 * the other settings routes: it acts for one session.
 */
export async function POST(request: Request): Promise<Response> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as {
    languages?: unknown;
  } | null;
  const languages = parseSpokenLanguages(body?.languages);
  if (!languages) {
    return NextResponse.json({ error: "invalid_languages" }, { status: 400 });
  }
  if (!(await isSupporter(session.user.id))) {
    return NextResponse.json({ error: "not_a_supporter" }, { status: 403 });
  }
  await setSpokenLanguages(session.user.id, languages);
  // The profile carries them, so its cached copy is dropped now rather than
  // when it runs out. The boards follow at their next hourly pass.
  const wg = wgIdentityFromAccountKey(await wargamingAccountOf(session.user.id));
  if (wg) revalidatePlayerProfile(wg.region, session.user.name);
  return NextResponse.json({ ok: true, languages });
}
