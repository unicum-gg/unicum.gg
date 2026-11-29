import { REGIONS, isRegion } from "@unicum.gg/wargaming";
import { ARTICLE_CHECKS_PER_TICK as PER_TICK, checkMonthlyArticles } from "@unicum.gg/core/portal-events";

/**
 * Ask the portal whether the monthly entries' articles answer, until nothing
 * is left to ask (the hourly cron does it 25 links a tick). `[eu|na|asia]`
 * limits it to one region.
 */
const only = process.argv.slice(2).find(isRegion);
await Promise.all(
  (only ? [only] : REGIONS).map(async (region) => {
    let asked = 0;
    // A full batch means more is waiting; a short one is the open entries
    // whose article is still a draft, which are asked again every tick.
    for (let n = PER_TICK; n === PER_TICK && asked < 1000; asked += n) n = await checkMonthlyArticles(region);
    console.log(`${region}: ${asked} asked`);
  }),
);
process.exit(0);
