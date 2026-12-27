import { getToolName, isToolUIPart, jsonSchema, tool, type ToolSet, type UIMessage } from "ai";
import { CHAT_OFFER_PACK, CHAT_OFFER_TOOL, ChatOffer, parseChatOffer } from "@unicum.gg/shared";
import { ModKey } from "@/services/mod/catalog";

/** When each product is worth a card, which is all the model decides. */
const WHEN: Record<ChatOffer, string> = {
  [ChatOffer.Twitch]: "twitch: the reader streams or is about to (a stream title, streaming their games, their chat)",
  [ChatOffer.Discord]: "discord: the reader wants to follow updates, talk with other players, or hear back about a video or review they sent",
  [ChatOffer.Bot]: "bot: the reader runs or plays on a Discord server, or wants stats inside Discord",
  [ChatOffer.Mods]: "mods: the reader would use one of our game mods (listed under `mod`), wants the detail of their own battles or their loadouts on the site, which any of them uploads, or asks you to analyse their own stats, how to improve or which of their tanks to play (the battle by battle detail is what shows where they lose; offer the pack unless one mod fits better)",
};

/** What each mod is for, so the model can name the one the conversation is about. */
const MOD_WHEN: Record<ModKey, string> = {
  [ModKey.Statistics]: "every player's rating and clan languages in battle and in the battle results",
  [ModKey.Twitch]: "their Twitch chat inside the game, and answering it from the battle chat",
  [ModKey.Reload]: "telling the team they are reloading, by itself",
  [ModKey.Skirmish]: "sorting the member list of a Skirmish or Stronghold battle room",
  [ModKey.Minimap]: "player names under the vehicles on the minimap",
};

/**
 * Offering the reader one of the site's products, as a card under the answer.
 *
 * The assistant never mentioned any of them on its own: a reader asked for
 * stream titles a dozen times over a week (2026-12-18 to 12-25) with no Twitch
 * linked, while linking it lists the channel on the site whenever it goes
 * live. A sentence in the answer would rest on the model to word it right and
 * say it once; the card is our copy in the reader's language and a button that
 * does it, and this list is what keeps it honest: `offers` holds only what the
 * account does not have yet and was not offered earlier in the conversation
 * (`chatOffersFor`, then the route), so with nothing left the tool is absent.
 *
 * The mods are several, not one: a pack and a mod per feature, and a card for
 * the one the conversation is about (the Twitch mod for a streamer) says far
 * more than the catalogue. `mods` is what `/mods` offers right now, so a card
 * never leads to a page a reader cannot open; the pack is always there.
 */
export function offerTools(offers: readonly ChatOffer[], mods: readonly ModKey[] = []): ToolSet {
  if (offers.length === 0) return {};
  const modChoices = [...mods.map((key) => `- ${key}: ${MOD_WHEN[key]}`), `- ${CHAT_OFFER_PACK}: all of them in one install, when no single one fits`];
  return {
    [CHAT_OFFER_TOOL]: tool({
      description: `Show the reader a card offering one of the site's products they do not have yet, with a button to get it. Whenever the conversation matches one of these, call it in your first step, alongside the other tools you call to answer, and not otherwise (one product per answer at most):\n${offers.map((o) => `- ${WHEN[o]}`).join("\n")}\nThe card says what the product brings: do not describe it in your text, and still answer the question fully.`,
      inputSchema: jsonSchema<{ product: ChatOffer; mod?: string }>({
        type: "object",
        properties: {
          product: { type: "string", enum: [...offers], description: "The product to offer." },
          ...(offers.includes(ChatOffer.Mods)
            ? {
                mod: {
                  type: "string",
                  enum: [...mods, CHAT_OFFER_PACK],
                  description: `With product "mods", which mod the card offers:\n${modChoices.join("\n")}`,
                },
              }
            : {}),
        },
        required: ["product"],
      }),
      execute: async () => "Shown under your answer. Do not mention it in your text.",
    }),
  };
}

/** The products already offered in a conversation, so none is offered twice. */
export function offeredIn(messages: readonly UIMessage[]): Set<ChatOffer> {
  const offered = new Set<ChatOffer>();
  for (const message of messages) {
    for (const part of message.parts) {
      if (!isToolUIPart(part) || getToolName(part) !== CHAT_OFFER_TOOL) continue;
      const offer = parseChatOffer(part.input);
      if (offer) offered.add(offer.product);
    }
  }
  return offered;
}
