/** The tool an answer calls to offer the reader one of the site's products.
 * The page draws a card under the answer, with our own copy and a button that
 * does the thing, so the model only ever decides when. */
export const CHAT_OFFER_TOOL = "suggest_product";

/** What the assistant may offer. */
export enum ChatOffer {
  /** Link a Twitch channel: listed on the site while live, the streamer
   * badge, and the mod writing in the chat. */
  Twitch = "twitch",
  /** Link Discord: the community server under the Wargaming name. */
  Discord = "discord",
  /** The Discord bot, for the reader's own server. */
  Bot = "bot",
  /** The game mods: one of them, or the pack holding them all. */
  Mods = "mods",
}

/** The mod an offer of `Mods` names when it names the whole pack rather than
 * one mod. The mods themselves are keyed as their pages are (`/mods/<key>`). */
export const CHAT_OFFER_PACK = "pack";

/** One offer as the model made it. */
export type ChatOfferCall = {
  product: ChatOffer;
  /** For `Mods`: the mod's key, or `CHAT_OFFER_PACK`. Read as the pack when
   * absent, and checked against the catalogue by whoever draws it. */
  mod?: string;
};

export function isChatOffer(value: unknown): value is ChatOffer {
  return (Object.values(ChatOffer) as unknown[]).includes(value);
}

/** Read an offer out of a tool call's input, which the model wrote. */
export function parseChatOffer(input: unknown): ChatOfferCall | null {
  if (!input || typeof input !== "object") return null;
  const { product, mod } = input as Record<string, unknown>;
  if (!isChatOffer(product)) return null;
  return product === ChatOffer.Mods && typeof mod === "string" ? { product, mod } : { product };
}
