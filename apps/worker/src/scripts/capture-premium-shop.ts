// Record which vehicles each realm's Premium Shop sells, by hand, outside the cron.
//
//   pnpm --filter @unicum.gg/worker capture-premium-shop
//   pnpm --filter @unicum.gg/worker capture-premium-shop --dry
//
// One pass over the regions with a shop. `--dry` prints each realm's list and
// reads one vehicle page for its link, writing nothing.
import { RegionCapability, regionsWith } from "@unicum.gg/shared";
import { Region } from "@unicum.gg/wargaming";
import { wg } from "@unicum.gg/core/wargaming/client";
import { captureAllPremiumShops } from "@unicum.gg/core/premium-shop/cron";

async function dry(): Promise<void> {
  for (const region of regionsWith(RegionCapability.PremiumShop)) {
    if (region === Region.CN) {
      const products = await wg.region(region).portal.cnShop.vehicles();
      console.log(`\nCN (${products.length} on sale)`);
      if (products[0]) console.log(`  ${products[0].vehicleCd}: ${products[0].url}`);
      continue;
    }
    const tankopedia = wg.region(region).portal.tankopedia;
    const listed = await tankopedia.premiumShopVehicles();
    console.log(`\n${region.toUpperCase()} (${listed.length} on sale)`);
    console.log(`  ${listed.map((v) => v.techName).join(", ")}`);
    if (listed[0]) console.log(`  ${listed[0].techName}: ${await tankopedia.buyLink(listed[0])}`);
  }
}

async function main(): Promise<void> {
  if (process.argv.includes("--dry")) await dry();
  else console.log("[capture-premium-shop]", await captureAllPremiumShops());
  process.exit(0);
}

main().catch((err) => {
  console.error("[capture-premium-shop] failed:", err);
  process.exit(1);
});
