import { goldToMoney } from "@unicum.gg/shared";
import { Region } from "@unicum.gg/wargaming";
import type { TankOfferForSchema } from "@/lib/schema-org";

/**
 * The offer a tank page states in its markup, or null when the region's shop
 * does not sell the vehicle today or no price can be put on it.
 *
 * China's shop publishes its price and that is the one stated. Wargaming's
 * realms publish none outside their shop, so the price is the hero's own
 * estimate from the gold cost, the figure the reader sees beside it; a reward
 * vehicle's gold cost is a restore price rather than a sale price, and states
 * nothing.
 */
export function tankShopOffer(args: {
  region: Region;
  shopUrl: string | null;
  shopPrice: { amount: number; currency: string } | null;
  buyGold: number | null;
  isReward: boolean;
}): TankOfferForSchema | null {
  const { region, shopUrl, shopPrice, buyGold, isReward } = args;
  if (!shopUrl) return null;
  const seller = region === Region.CN ? "360" : "Wargaming";
  if (shopPrice) {
    return { url: shopUrl, price: shopPrice.amount, currency: shopPrice.currency, seller };
  }
  if (isReward || !buyGold || buyGold <= 0) return null;
  const estimate = goldToMoney(region, buyGold);
  if (!estimate) return null;
  return { url: shopUrl, price: estimate.amount, currency: estimate.currency, seller };
}
