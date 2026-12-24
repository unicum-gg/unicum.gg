import { premiumShopByRegion } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";

export type PremiumShopOffer = {
  /** The vehicle's page in the shop, without tracking parameters. */
  url: string;
  /** What the shop itself charges, where its listing says (China only). */
  price: { amount: number; currency: string } | null;
};

/**
 * A vehicle the region's shop sells today: its page there and, where the shop
 * publishes it, its price. Null when it is not on sale there (or the realm has
 * no shop we read).
 */
export async function getPremiumShopOffer(
  region: Region,
  tankId: number,
): Promise<PremiumShopOffer | null> {
  const table = premiumShopByRegion[region];
  const [row] = await db
    .select({ url: table.shopUrl, price: table.price, currency: table.currency })
    .from(table)
    .where(and(eq(table.tankId, tankId), eq(table.onSale, true), isNotNull(table.shopUrl)))
    .limit(1);
  if (!row?.url) return null;
  return {
    url: row.url,
    price:
      row.price != null && row.currency ? { amount: row.price, currency: row.currency } : null,
  };
}
