// Drain a realm's clan refresh queue by hand, without starting the cron loop.
//
//   pnpm --filter @unicum.gg/worker drain-clan-queue [eu|na|asia|cn] [--passes N]
//
// What this is for is a realm being brought up, where `seed-clans` has just
// queued tens of thousands of clans and nothing is draining them yet. Running
// the worker instead would start EVERY cron for EVERY region and take the
// `cron_leader` lease away from the deployed one, so a laptop would begin
// serving production's jobs from an address Wargaming has not allowlisted.
// This takes one region and one job, and holds no lease at all.
//
// One pass is `drainClanRefreshQueueForRegion`, the same function the cron
// ticks, so a clan is fetched and written exactly as it would be in
// production. The pacing is the realm's own limiter rather than anything
// here, so passes are run back to back and the pool decides the speed.
//
// Interruptible: a pass claims a batch, writes it and moves on, so stopping
// between passes loses nothing and the next run picks the queue up where it
// stands.
import { numberArg, regionArgs } from "./args";
import { RegionCapability } from "@unicum.gg/shared";
import { drainClanRefreshQueueForRegion } from "@unicum.gg/core/clans/refresh-cron";
import { clanRefreshQueueByRegion } from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";

// `db.$count` rather than a `count()` select, so this script needs no direct
// drizzle-orm dependency of its own: the worker package does not declare one,
// and core is what owns the database stack.
async function remaining(region: Region): Promise<number> {
  return Number(await db.$count(clanRefreshQueueByRegion[region]));
}

async function drainRegion(region: Region, passes?: number): Promise<void> {
  const started = Date.now();
  let pass = 0;

  for (;;) {
    const left = await remaining(region);
    if (left === 0) {
      console.log(`[${region}] queue empty after ${pass} passes`);
      return;
    }
    if (passes !== undefined && pass >= passes) {
      console.log(`[${region}] stopping after ${pass} passes, ${left} left`);
      return;
    }

    await drainClanRefreshQueueForRegion(region);
    pass += 1;

    if (pass % 10 === 0) {
      const elapsed = Math.round((Date.now() - started) / 1000);
      console.log(`[${region}] pass ${pass}: ${left} queued (${elapsed}s)`);
    }
  }
}

async function main(): Promise<void> {
  const regions = regionArgs(RegionCapability.Clans);
  const passes = numberArg("--passes");
  for (const region of regions) await drainRegion(region, passes);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
