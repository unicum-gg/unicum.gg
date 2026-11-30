import { wgIdentityFromAccountKey, type WgIdentity } from "@unicum.gg/shared";
import {
  verifyGameJwt,
  verifyGameToken,
} from "@unicum.gg/core/auth/game-client-account";
import { wargamingAccountOf } from "@unicum.gg/core/game-link";
import { gameClientSecret, gameClientUser } from "@/services/game";
import {
  looksLikeClientProof,
  readClientProof,
} from "@unicum.gg/core/auth/game-client-proof";

export type ProvenAccount = WgIdentity;

/**
 * The account a request speaks for, or what would not prove it.
 *
 * The refusal exists because `not_authenticated` on its own told a client
 * nothing it could act on, and the mod writes the body it gets into the game
 * log: a player whose uploads stopped had a line that named the symptom and
 * no cause. Every value names something about the caller's own proof, so
 * none of it is about anyone else:
 *
 *   no_proof         neither a bearer secret nor a token and a region
 *   bearer_unknown   a secret that names no link, which is what a link
 *                    revoked on the site looks like from here
 *   bad_region       a region header no realm answers to
 *   wg:<CODE>        Wargaming's own verdict on the client's token
 *   wg_http:<status> Wargaming answered, but not with an answer
 *   wg_unreachable   Wargaming did not answer at all
 */
export type AccountProof =
  | { account: ProvenAccount }
  | { refusal: string };

/**
 * The Wargaming account a game-mod request may speak for, or null.
 *
 * Every endpoint the mod writes to needs this and needs it to mean the same
 * thing, which is why it lives here rather than in one route: what the mod
 * sends is only ever a statement about the caller's OWN account, and the value
 * of everything it publishes rests on nobody being able to write under
 * somebody else's name. A nickname in a body would be a claim. This is a fact.
 *
 * Proven two ways, and neither asks anything of the player:
 *
 * - a client whose player has linked their unicum.gg account authenticates
 *   with the link's own secret, and the account comes from the link;
 * - any other client sends the game's own **WGNI_JWT**, and Wargaming's clan
 *   gateway is asked to spend it, which only succeeds for a genuine token.
 *   The older header sent half of a browser sign-in pair instead, which no
 *   Wargaming API would ever accept: `verifyGameJwt` tells that story.
 *
 * The second is the one that matters, because most people running the mod have
 * never signed in here and a feature that only worked for those who had would
 * describe the wrong half of the playerbase.
 *
 * The link is preferred because it costs no call to Wargaming. It carries one
 * cost of its own, worth knowing before leaning on the region it reports: a
 * link's realm is the one the player signed in with on unicum.gg, not the one
 * the client in front of them is playing. Anything that writes per region
 * should check what it was handed against what the payload itself says (the
 * battle endpoint does, against the cluster in the results).
 */
export async function accountProof(req: Request): Promise<AccountProof> {
  // Our own minted secret first: a signature check, no database row and no
  // call to Wargaming. A client that has one sends nothing else, and one
  // whose proof has expired falls through to prove itself again below rather
  // than being refused for holding an old one.
  const bearer = gameClientSecret(req);
  if (bearer && looksLikeClientProof(bearer)) {
    const minted = readClientProof(bearer);
    if (minted) return { account: minted };
  }
  const linked = await linkedAccount(req);
  if (linked) return { account: linked };
  const region = req.headers.get("x-wargaming-region");
  // The game's own JWT, which is the proof that works: see `verifyGameJwt`.
  // Tried before the old header so a client sending both is proven rather
  // than refused, which is what every client does for one release while the
  // mod rolls over.
  const jwt = req.headers.get("x-wargaming-jwt");
  if (jwt && region) {
    const proven = await verifyGameJwt(region, jwt);
    return "account" in proven
      ? { account: proven.account }
      : { refusal: proven.refused };
  }
  const token = req.headers.get("x-wargaming-token");
  if (!token || !region) {
    // A bearer that got this far reached us and named no link, which is a
    // different thing from a client that sent no proof at all: the first is
    // what a link revoked on the site looks like, and the mod forgets its
    // own secret on being told.
    return {
      refusal: req.headers.get("authorization")
        ? "bearer_unknown"
        : "no_proof",
    };
  }
  const verdict = await verifyGameToken(region, token);
  return "account" in verdict
    ? { account: verdict.account }
    : { refusal: verdict.refused };
}

/**
 * The one 401 the mod ever sees, carrying what refused it.
 *
 * `error` is left exactly as it was: it is what a client matches on, and a
 * reason beside it is additional rather than instead.
 */
export function notAuthenticated(refusal: string): Response {
  return Response.json(
    { error: "not_authenticated", reason: refusal },
    { status: 401 },
  );
}

/** The account behind a linked client's bearer secret, when there is one. */
async function linkedAccount(req: Request): Promise<ProvenAccount | null> {
  const client = await gameClientUser(req);
  if (!client) return null;
  // `<region>-<account id>`, as the Wargaming sign-in stores it, read by the
  // one reader there is for that key rather than split here again.
  return wgIdentityFromAccountKey(await wargamingAccountOf(client.userId));
}
