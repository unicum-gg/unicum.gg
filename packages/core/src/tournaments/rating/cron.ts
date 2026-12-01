import { scheduleCron } from "@unicum.gg/core/cron/scheduler";
import { COMPETITIVE_RATING_REGIONS, CompetitiveFormat } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { rebuildCompetitiveRatings } from "./index";

// Nightly, after the hourly archive pass has had the evening's tournaments to
// settle, and away from the 03:30 by-tank walk. A board that moves once a day
// is the right pace for a rating built from tournaments, which are played a
// few times a week, and the whole recompute is seconds of local work.
const SCHEDULE = "50 4 * * *";

export function startCompetitiveRatingCron(): void {
  for (const region of COMPETITIVE_RATING_REGIONS) {
    const name = `competitive-rating-cron-${region}`;
    if (scheduleCron(name, SCHEDULE, () => runCompetitiveRating(region))) {
      console.log(`[${name}] competitive rating rebuild scheduled (${SCHEDULE})`);
    }
  }
}

export async function runCompetitiveRating(region: Region): Promise<void> {
  const at = Date.now();
  const result = await rebuildCompetitiveRatings(region, CompetitiveFormat.Onslaught);
  console.log(
    `[competitive-rating-cron-${region}] ${result.matches} matches, ${result.tracked} players rated: ` +
      `${result.players} ranked, ${result.clans} clans, in ${Date.now() - at}ms`,
  );
}
