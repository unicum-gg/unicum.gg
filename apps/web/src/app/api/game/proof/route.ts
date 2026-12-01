import { mintClientProof } from "@unicum.gg/core/auth/game-client-proof";
import { consumeQuota } from "@unicum.gg/core/lib/request-quota";
import {
  accountProof,
  notAuthenticated,
} from "@/services/game/proven-account";

export const dynamic = "force-dynamic";

/**
 * What one account may ask for in an hour.
 *
 * A client asks once and keeps the answer for a month, so anything above a
 * handful is a client in a loop or a reinstall; five leaves room for both
 * without letting one account spend the gateway's patience for everybody.
 */
const MINT_QUOTA = { limit: 5, windowSeconds: 3600 };

/**
 * Trades the game's own one-shot token for a secret the client can keep.
 *
 * The mod proves its account by minting a WGNI_JWT and letting us spend it at
 * Wargaming's clan gateway. That proof is sound and expensive: the game mints
 * one such token every ten seconds through a single shared requester, so the
 * three uploads that reach the garage together queue for them, and every
 * upload would otherwise put Wargaming between a player and their own data.
 *
 * So a client proves itself once here and gets a secret of ours back, which
 * it then sends as `Authorization: Bearer` exactly as a linked client does.
 * The secret is signed rather than stored (`game-client-proof.ts`): nothing
 * is written down, and a deployment with no signing key simply mints none,
 * leaving the client to go on proving itself per upload as it did before.
 *
 * Not part of the public API. Its only caller is the mod, and what it hands
 * back describes the caller's own account and nobody else's.
 */
export async function POST(req: Request): Promise<Response> {
  const proof = await accountProof(req);
  if ("refusal" in proof) return notAuthenticated(proof.refusal);
  const quota = await consumeQuota(
    `game-proof:${proof.account.region}:${proof.account.accountId}`,
    MINT_QUOTA,
  );
  if (!quota.allowed) {
    return Response.json(
      { error: "too_many_mints" },
      { status: 429, headers: { "retry-after": String(quota.resetSeconds) } },
    );
  }
  const secret = mintClientProof(proof.account);
  if (!secret) {
    // No signing key on this deployment. Not an error the client can act on,
    // and not one worth a 500: it keeps proving itself per upload.
    return Response.json({ secret: null }, { status: 200 });
  }
  return Response.json({ secret, accountId: proof.account.accountId });
}
