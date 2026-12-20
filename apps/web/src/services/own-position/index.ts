import { headers } from "next/headers";
import { auth } from "@unicum.gg/core/auth";
import type { Region } from "@unicum.gg/wargaming";
import { wgIdentityFromEmail } from "@/lib/wg-session";

/** A `/me` answer is personal, so nothing between us and the reader keeps it. */
export const NO_STORE = { headers: { "cache-control": "private, no-store" } };

/**
 * Who is asking a board's `/me` endpoint for their place. The subject is always
 * the session and never a parameter, so nobody can ask for somebody else's.
 *
 * `accountId` is set only when the account lives on the region asked about:
 * signed out, or signed in on another server, the endpoint answers with the
 * two account fields alone, which is what the floating row needs to offer the
 * login or point at the reader's own server.
 */
export async function readOwnAccount(region: Region): Promise<{
  account: { signed_in: boolean; account_region: string | null };
  accountId: number | null;
}> {
  const session = await auth.api.getSession({ headers: await headers() });
  const wg = wgIdentityFromEmail(session?.user?.email);
  return {
    account: {
      signed_in: Boolean(session?.user && wg),
      account_region: wg?.region ?? null,
    },
    accountId: session?.user && wg && wg.region === region ? wg.accountId : null,
  };
}
