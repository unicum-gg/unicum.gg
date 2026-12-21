// Announce the new fastest three marks by hand, outside the hourly tick.
//
//   pnpm --filter @unicum.gg/worker mark-records:dry [--hours N]  → print the card for the
//                                                                  last N hours (default 6), queue and post nothing
//   pnpm --filter @unicum.gg/worker mark-records                   → detect and post now
//
// Both pin `NEXT_PUBLIC_APP_URL` to the live site, since every link on the card
// comes from it.
import { describeAnnouncement } from "@unicum.gg/core/discord/announce";
import {
  MarkRecordsOutcome,
  publishMarkRecords,
} from "@unicum.gg/core/mark-records";

async function main(): Promise<void> {
  const dryRun = process.argv.includes("--dry");
  const at = process.argv.indexOf("--hours");
  const windowHours = at > 0 ? Number(process.argv[at + 1]) : undefined;
  const result = await publishMarkRecords({ dryRun, windowHours });
  console.log(`mark-records: ${result.outcome} (${result.count} record(s))`);
  if (result.announcement)
    console.log(describeAnnouncement(result.announcement));
  process.exit(result.outcome === MarkRecordsOutcome.Failed ? 1 : 0);
}

main().catch((err) => {
  console.error("[mark-records] failed:", err);
  process.exit(1);
});
