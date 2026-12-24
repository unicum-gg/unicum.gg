import { RegionCapability, regionsWith } from "@unicum.gg/shared";
import { scheduleCron } from "@unicum.gg/core/cron/scheduler";
import { capturePremiumShop } from "./capture";

/**
 * Every three hours, at nineteen past (a minute no hourly portal job holds).
 * The shop's lineup moves a few times a week, so this is far finer than what
 * it records, and a tick that is not the first of a region is one request.
 */
const SCHEDULE = "19 */3 * * *";

/** Capture every region that has a Premium Shop, one after the other. */
export async function captureAllPremiumShops(): Promise<Record<string, string>> {
  const results: Record<string, string> = {};
  for (const region of regionsWith(RegionCapability.PremiumShop)) {
    try {
      const { onSale, linksRead } = await capturePremiumShop(region);
      results[region] = `${onSale} on sale, ${linksRead} links read`;
    } catch (err) {
      results[region] = "failed";
      console.error(`[premium-shop-cron] ${region} failed:`, err);
    }
  }
  return results;
}

export function startPremiumShopCron(): void {
  if (
    scheduleCron("premium-shop-cron", SCHEDULE, async () => {
      console.log("[premium-shop-cron] captured", await captureAllPremiumShops());
    })
  ) {
    console.log(`[premium-shop-cron] scheduled (${SCHEDULE})`);
  }
}
