import { scheduleCron } from "@unicum.gg/core/cron/scheduler";
import { MarkRecordsOutcome, markRecordsEnabled, publishMarkRecords } from ".";

/**
 * Every two minutes, round the clock: a record is somebody's evening, whenever
 * that is, and the point is that it shows up while they are still in the
 * garage. A tick that finds nothing new costs one indexed read per region
 * (`*_tank_mark_holders_fresh3_idx`, migration 0174).
 */
const SCHEDULE = "*/2 * * * *";

/** Production only, for the changelog crons' reason: a dev machine holding
 * the bot token would post to the community's channel itself. Locally, run
 * `pnpm --filter @unicum.gg/worker mark-records:dry`. */
export function startMarkRecordsCron(): void {
  if (process.env.NODE_ENV !== "production") {
    console.log("[mark-records-cron] development, not scheduling");
    return;
  }
  if (!markRecordsEnabled()) {
    console.log("[mark-records-cron] not configured, not scheduling");
    return;
  }
  if (
    !scheduleCron("mark-records-cron", SCHEDULE, async () => {
      const result = await publishMarkRecords();
      if (
        result.outcome === MarkRecordsOutcome.Announced ||
        result.outcome === MarkRecordsOutcome.Failed
      ) {
        console.log(
          `[mark-records-cron] ${result.outcome} (${result.count} record(s))`,
        );
      }
    })
  ) {
    return;
  }
  console.log(`[mark-records-cron] scheduled (${SCHEDULE})`);
}
