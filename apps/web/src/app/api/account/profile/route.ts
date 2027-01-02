import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { ErasureReason } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { auth } from "@unicum.gg/core/auth";
import { wargamingAccountOf } from "@unicum.gg/core/game-link";
import {
  erasureReasonOf,
  removeProfile,
  restoreProfile,
} from "@unicum.gg/core/erasure/erase";
import {
  confirmsRemoval,
  parseWargamingAccount,
  removalAvailable,
} from "@/services/account/profile-removal";
import { revalidatePlayerProfile } from "@/services/players/revalidate";

// Per-session and a write; never cached.
export const dynamic = "force-dynamic";

/**
 * A player removes their own profile from the site, or shows it again.
 *
 * Internal, like `/api/account/me`: it acts for the signed-in session and for
 * nobody else, and the account it acts on is the one the Wargaming sign-in
 * bound to that session, which is the proof of ownership a right to object
 * needs (GDPR art. 21). No parameter names an account, so nobody can remove
 * somebody else's.
 *
 * The removal is the account erasure (`@unicum.gg/core/erasure`) under its own
 * reason: everything held on the account goes, and the database keeps it out
 * until the player asks for it back.
 */
type SessionAccount =
  | { ok: false; response: Response }
  | { ok: true; account: { region: Region; accountId: number }; nickname: string };

async function sessionAccount(): Promise<SessionAccount> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return { ok: false, response: NextResponse.json({ error: "not_logged_in" }, { status: 401 }) };
  }
  const account = parseWargamingAccount(await wargamingAccountOf(session.user.id));
  if (!account) {
    return {
      ok: false,
      response: NextResponse.json({ error: "no_wargaming_account" }, { status: 409 }),
    };
  }
  if (!removalAvailable(account.region)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "not_available_on_region" }, { status: 409 }),
    };
  }
  return { ok: true, account, nickname: session.user.name };
}

/** Remove the profile. Body: `{ "confirm": "<the nickname>" }`. */
export async function POST(req: Request): Promise<Response> {
  const resolved = await sessionAccount();
  if (!resolved.ok) return resolved.response;
  const { account, nickname } = resolved;
  const body = (await req.json().catch(() => null)) as { confirm?: unknown } | null;
  if (!confirmsRemoval(body?.confirm, nickname)) {
    return NextResponse.json({ error: "confirmation_mismatch" }, { status: 400 });
  }
  // The stored nicknames are the current one and every former one its name
  // history held; the session's is the one signed in with. Every page goes.
  const stored = await removeProfile(account.region, account.accountId);
  for (const name of new Set([nickname, ...stored])) revalidatePlayerProfile(account.region, name);
  return NextResponse.json({ profileRemoved: true });
}

/** Show the profile again. Only a removal of the player's own can be undone. */
export async function DELETE(): Promise<Response> {
  const resolved = await sessionAccount();
  if (!resolved.ok) return resolved.response;
  const { account, nickname } = resolved;
  const lifted = await restoreProfile(account.region, account.accountId);
  if (!lifted) {
    const reason = await erasureReasonOf(account.region, account.accountId);
    if (reason !== null && reason !== ErasureReason.Objection) {
      return NextResponse.json({ error: "not_restorable" }, { status: 409 });
    }
  }
  revalidatePlayerProfile(account.region, nickname);
  return NextResponse.json({ profileRemoved: false });
}
