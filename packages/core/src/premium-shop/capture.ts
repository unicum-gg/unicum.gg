import { premiumShopByRegion, vehiclesByRegion } from "@unicum.gg/shared";
import { CN_SHOP_CURRENCY, Region } from "@unicum.gg/wargaming";
import { and, eq, inArray, isNull, lt, notInArray, or, sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { wg } from "@unicum.gg/core/wargaming/client";
import { paced, readPastChallenge } from "@unicum.gg/core/portal-events/paced";

/**
 * How long a vehicle's shop link is trusted before its page is read again. A
 * product keeps its page across sales (the Löwe's has not moved), so a week is
 * plenty, and it is what keeps a capture to a handful of pages.
 */
const LINK_RECHECK_MS = 7 * 24 * 60 * 60 * 1000;

/** The most vehicle pages one capture reads, a few seconds apart. The first
 * capture of a region needs about fifty and takes three ticks. */
const LINKS_PER_CAPTURE = 20;

export type PremiumShopCapture = { onSale: number; linksRead: number };

/** A vehicle on sale, with its link and price when the listing carries them. */
type Listed = {
  tankId: number;
  tag: string;
  shopUrl?: string;
  price?: { amount: number; currency: string };
};

/** What the three Wargaming realms' Tankopedias list as on sale. */
async function tankopediaListing(region: Region): Promise<Listed[]> {
  const listed = await wg.region(region).portal.tankopedia.premiumShopVehicles();
  return listed.map((v) => ({ tankId: v.vehicleCd, tag: v.techName }));
}

/**
 * What China's shop sells, link included. The shop names no client tag, so it
 * is read from the realm's own catalogue, and a vehicle the catalogue does not
 * hold yet is left out until it does.
 */
async function cnShopListing(): Promise<Listed[]> {
  const products = await wg.region(Region.CN).portal.cnShop.vehicles();
  if (products.length === 0) return [];
  const vehicles = vehiclesByRegion[Region.CN];
  const tags = new Map(
    (
      await db
        .select({ tankId: vehicles.tankId, tag: vehicles.tag })
        .from(vehicles)
        .where(inArray(vehicles.tankId, products.map((p) => p.vehicleCd)))
    ).map((v) => [v.tankId, v.tag]),
  );
  return products.flatMap((p) => {
    const tag = tags.get(p.vehicleCd);
    return tag
      ? [
          {
            tankId: p.vehicleCd,
            tag,
            shopUrl: p.url,
            price: { amount: p.price, currency: CN_SHOP_CURRENCY },
          },
        ]
      : [];
  });
}

/**
 * Record which vehicles the region's Premium Shop sells and the link to each.
 *
 * One catalogue request says what is on sale; the vehicle pages are only read
 * for a link we do not hold yet or have not confirmed in a week, so a normal
 * capture is one request. An empty catalogue is refused rather than recorded:
 * the shop has never sold nothing, and reading it as such would take every
 * vehicle off sale until the next capture.
 */
export async function capturePremiumShop(region: Region): Promise<PremiumShopCapture> {
  const table = premiumShopByRegion[region];
  const portal = wg.region(region).portal.tankopedia;
  const listed =
    region === Region.CN ? await cnShopListing() : await tankopediaListing(region);
  if (listed.length === 0) {
    throw new Error(`[premium-shop] the ${region} shop lists nothing on sale`);
  }

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .insert(table)
      .values(
        listed.map((v) => ({
          tankId: v.tankId,
          tag: v.tag,
          onSale: true,
          // A listing that carries the link has just confirmed it.
          shopUrl: v.shopUrl ?? null,
          linkCheckedAt: v.shopUrl ? now : null,
          price: v.price?.amount ?? null,
          currency: v.price?.currency ?? null,
          firstSeenAt: now,
          lastSeenAt: now,
        })),
      )
      .onConflictDoUpdate({
        target: table.tankId,
        set: {
          tag: sql`excluded.tag`,
          onSale: true,
          lastSeenAt: now,
          shopUrl: sql`coalesce(excluded.shop_url, ${table.shopUrl})`,
          linkCheckedAt: sql`coalesce(excluded.link_checked_at, ${table.linkCheckedAt})`,
          // The listing is the price's only source, so a listing without one
          // is a realm that publishes none, not a price gone missing.
          price: sql`excluded.price`,
          currency: sql`excluded.currency`,
        },
      });
    await tx
      .update(table)
      .set({ onSale: false })
      .where(
        and(
          eq(table.onSale, true),
          notInArray(
            table.tankId,
            listed.map((v) => v.tankId),
          ),
        ),
      );
  });

  // China's listing carries every link, so there is no page left to read.
  if (region === Region.CN) return { onSale: listed.length, linksRead: 0 };

  const due = await db
    .select({ tankId: table.tankId, tag: table.tag })
    .from(table)
    .where(
      and(
        eq(table.onSale, true),
        or(
          isNull(table.shopUrl),
          isNull(table.linkCheckedAt),
          lt(table.linkCheckedAt, new Date(now.getTime() - LINK_RECHECK_MS)),
        ),
      ),
    )
    .orderBy(sql`${table.linkCheckedAt} asc nulls first`)
    .limit(LINKS_PER_CAPTURE);

  let linksRead = 0;
  for (const [i, row] of due.entries()) {
    if (i > 0) await paced();
    try {
      // A retry after the shield goes out on the next egress lane, which on
      // EU is the one the shield lets through.
      const link = await readPastChallenge(() =>
        portal.buyLink({ vehicleCd: row.tankId, techName: row.tag }),
      );
      await db
        .update(table)
        .set({
          // A page that has lost its button keeps the link it had: the product
          // page outlives a sale, and the catalogue is what says on sale or not.
          shopUrl: link ?? sql`${table.shopUrl}`,
          linkCheckedAt: new Date(),
        })
        .where(eq(table.tankId, row.tankId));
      linksRead++;
    } catch (err) {
      console.warn(`[premium-shop] ${region} ${row.tag}: ${(err as Error).message}`);
    }
  }
  return { onSale: listed.length, linksRead };
}
