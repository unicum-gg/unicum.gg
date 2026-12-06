import { wgIdentityFromAccountKey, type WgIdentity } from "@unicum.gg/shared";
import { wargamingAccountOf } from "@unicum.gg/core/game-link";
import { gameClientSecret, gameClientUser } from "@/services/game";

export type RatingVoter = {
  /** Better Auth user id: what a rating row, and its moderation, is keyed by. */
  userId: string;
  nickname: string;
  account: WgIdentity;
};

/**
 * Who a game-mod request may cast an opinion as, or what stops it.
 *
 * Stricter than `accountProof`, and it has to be. A rating row is unique per
 * (tank, Better Auth user), the moderation queue hangs its verdict on that
 * user, and the Discord notice is sent to them. A client proven only by the
 * game's own WGNI_JWT has a Wargaming account and no user here, so there is
 * nothing to hang any of that on: the mod's rating panel asks the player to
 * link their unicum.gg account first, which is the one-click flow the garage's
 * account card already carries.
 *
 * The region is the link's, like every other vote: the player's record lives on
 * the server they signed in with here, and that is also the server their vote
 * is credited to.
 *
 * The refusals are `accountProof`'s own words, for its reason: the mod writes
 * them into the game log, and they have to name something about the caller's
 * own proof that the player can act on. `no_proof` is a client that has never
 * linked, `bearer_unknown` one whose link the site no longer knows -- which is
 * what revoking it on the website looks like from here, and the one case where
 * the panel must offer to make the link again rather than a retry.
 */
export type VoterRefusal =
  "no_proof" | "bearer_unknown" | "no_wargaming_account";

export async function ratingVoter(
  req: Request,
): Promise<{ voter: RatingVoter } | { refusal: VoterRefusal }> {
  if (!gameClientSecret(req)) return { refusal: "no_proof" };
  const client = await gameClientUser(req);
  if (!client) return { refusal: "bearer_unknown" };
  const account = wgIdentityFromAccountKey(
    await wargamingAccountOf(client.userId),
  );
  // A linked account with no Wargaming account behind it cannot be read for a
  // record, so it cannot vote either. Told apart from an absent link because
  // the two ask the player for different things, and "link your account" to
  // somebody who has is no instruction at all.
  if (!account) return { refusal: "no_wargaming_account" };
  return { voter: { userId: client.userId, nickname: client.name, account } };
}
