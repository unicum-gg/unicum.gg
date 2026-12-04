// Rebuild the competitive rating boards (players and clans) from the
// tournament mirror, now rather than at the nightly slot.
//
//   pnpm --filter @unicum.gg/worker rate-tournaments [eu|na]
//
// Local work only, no Wargaming call. Idempotent: the boards are recomputed
// from the whole history and replaced in one transaction.
import { regionArgs } from "./args";
import { hasCompetitiveRating, RegionCapability } from "@unicum.gg/shared";
import { runCompetitiveRating } from "@unicum.gg/core/tournaments/rating/cron";

async function main(): Promise<void> {
  for (const region of regionArgs(RegionCapability.Tournaments)) {
    if (!hasCompetitiveRating(region)) {
      console.log(`[competitive-rating-${region}] not published for this server, skipped`);
      continue;
    }
    await runCompetitiveRating(region);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error("[competitive-rating] failed:", err);
  process.exit(1);
});
