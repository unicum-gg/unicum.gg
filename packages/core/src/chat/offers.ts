import { eq } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { discordLinkEnabled } from "@unicum.gg/core/discord";
import { isTwitchEnabled } from "@unicum.gg/core/twitch";
import { account, AuthProvider, ChatOffer, gameLinks } from "@unicum.gg/shared";

/**
 * The products the assistant may still offer this reader: the ones that can be
 * had at all on this deployment, less the ones the account already has. A
 * Twitch or Discord link is an `account` row; the mod counts once a client has
 * linked itself to the account, which is what the mod's own sign-in does. The
 * bot is never known to be installed (it joins servers, not accounts), so it is
 * always on offer and the tool's description keeps it to readers who run one.
 */
export async function chatOffersFor(userId: string): Promise<ChatOffer[]> {
  const [providers, clients] = await Promise.all([
    db.select({ providerId: account.providerId }).from(account).where(eq(account.userId, userId)),
    db.select({ userId: gameLinks.userId }).from(gameLinks).where(eq(gameLinks.userId, userId)).limit(1),
  ]);
  const linked = new Set(providers.map((p) => p.providerId));
  const offers: ChatOffer[] = [];
  if (isTwitchEnabled() && !linked.has(AuthProvider.Twitch)) offers.push(ChatOffer.Twitch);
  if (discordLinkEnabled() && !linked.has(AuthProvider.Discord)) offers.push(ChatOffer.Discord);
  offers.push(ChatOffer.Bot);
  if (clients.length === 0) offers.push(ChatOffer.Mods);
  return offers;
}
