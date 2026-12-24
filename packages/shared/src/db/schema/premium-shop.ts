import { boolean, integer, numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { Region } from "@unicum.gg/wargaming";

/**
 * One physical table per region (eu_premium_shop_vehicles, ...): the vehicles
 * that realm's Premium Shop sells or has sold since we started reading it, with
 * the link to each one there.
 *
 * Read from the realm's Tankopedia rather than from the shop, which answers by
 * the visitor's address and so shows one realm to one server (see
 * `PortalTankopediaResource`). A vehicle leaving the shop keeps its row with
 * `on_sale` false, since when it was last on sale is worth knowing on its own
 * and is what it costs nothing to keep.
 */
export function makePremiumShopTable(region: string) {
  return pgTable(`${region}_premium_shop_vehicles`, {
    tankId: integer("tank_id").primaryKey(),
    /** The client tag, which the Tankopedia page address is built from. */
    tag: text("tag").notNull(),
    /** Whether the shop lists it on the last capture. */
    onSale: boolean("on_sale").notNull(),
    /** The shop's own product page, without tracking parameters. Null when
     * the Tankopedia lists the vehicle as on sale but its page carries no
     * "Buy" button, or has not been read yet. */
    shopUrl: text("shop_url"),
    /** When the vehicle's page was last read for that link. */
    linkCheckedAt: timestamp("link_checked_at", { withTimezone: true }),
    /** The shop's own price, where its listing publishes one (China's does),
     * in `currency`. Null on Wargaming's realms, whose Tankopedia gives none. */
    price: numeric("price", { precision: 10, scale: 2, mode: "number" }),
    /** ISO 4217 code of `price`. */
    currency: text("currency"),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull(),
    /** The last capture that listed it, whatever it says today. */
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull(),
  });
}

export type PremiumShopTable = ReturnType<typeof makePremiumShopTable>;
export type PremiumShopRow = PremiumShopTable["$inferSelect"];

export const premiumShopByRegion: Record<Region, PremiumShopTable> = {
  [Region.EU]: makePremiumShopTable(Region.EU),
  [Region.NA]: makePremiumShopTable(Region.NA),
  [Region.ASIA]: makePremiumShopTable(Region.ASIA),
  [Region.CN]: makePremiumShopTable(Region.CN),
  [Region.RU]: makePremiumShopTable(Region.RU),
};
