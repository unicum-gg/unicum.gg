// Snapshot a realm's due players by hand, without starting the pipeline.
//
//   pnpm --filter @unicum.gg/worker refresh-players [eu|na|asia|cn] [--chunks N]
//
// The companion of `seed-clans` and `drain-clan-queue`, for the same moment:
// a realm being brought up, where discovery has just created tens of
// thousands of player rows that hold a nickname and nothing else. Until each
// is snapshotted it has no battles, no rating and no win rate, so every board
// is empty and the distributions cannot be computed at all.
//
// One chunk is `refreshDuePlayersForRegion`, the same call the continuous
// pipeline makes, so a player is fetched and written exactly as in
// production. Running the worker instead would start every cron for every
// region and take the `cron_leader` lease from the deployed one.
//
// Interruptible: each chunk claims its players and writes them before the
// next, so stopping between chunks loses nothing and the next run claims
// whatever is still due.
import { numberArg, regionArgs } from "./args";
import { RegionCapability } from "@unicum.gg/shared";
import { refreshDuePlayersForRegion } from "@unicum.gg/core/players/snapshot-pipeline";
import type { Region } from "@unicum.gg/wargaming";

async function refreshRegion(region: Region, chunks?: number): Promise<void> {
  const started = Date.now();
  let done = 0;
  let ok = 0;
  let failed = 0;

  for (let chunk = 0; chunks === undefined || chunk < chunks; chunk += 1) {
    const result = await refreshDuePlayersForRegion(region);
    if (result.processed === 0) {
      console.log(`[${region}] nothing due after ${done} players`);
      break;
    }
    done += result.processed;
    ok += result.succeeded;
    failed += result.failed;

    const elapsed = Math.round((Date.now() - started) / 1000);
    console.log(
      `[${region}] ${done} players (${ok} ok, ${failed} failed) in ${elapsed}s`,
    );
  }

  console.log(
    `[${region}] done: ${done} players in ${Math.round((Date.now() - started) / 1000)}s`,
  );
}

async function main(): Promise<void> {
  // `PlayerSweep`, so a run with no region named does not re-flood a realm the
  // sweep is deliberately off on. Naming it still works, this being by hand.
  const regions = regionArgs(RegionCapability.PlayerSweep);
  const chunks = numberArg("--chunks");
  for (const region of regions) await refreshRegion(region, chunks);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
