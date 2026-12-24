import {
  PortalCalendarMissingError,
  PortalChallengeError,
  REGIONS,
  type Region,
} from "@unicum.gg/wargaming";
import { portalEventsByRegion } from "@unicum.gg/shared";
import { max } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { scheduleCron } from "@unicum.gg/core/cron/scheduler";
import { createStallAlert } from "@unicum.gg/core/cron/stall-alert";
import { capturePortalEvents } from "./capture";
import { checkMonthlyArticles } from "./article-check";
import { captureMonthlyEvents, monthsAround } from "./monthly";
import { portalEventsPublishingEnabled, publishPortalEvents } from "./publish";
import { publishMonthlyEvents } from "./publish-monthly";

/**
 * Hourly, at twelve past: the widget changes a few times a week, and an entry
 * stays on it for days, so an hour is far finer than anything it does. The
 * minute is one no other hourly job holds.
 */
const SCHEDULE = "12 * * * *";

/** Where a region no capture reached since the top of the hour is asked again. */
const CATCHUP_SCHEDULE = "27,42 * * * *";

/**
 * A portal page that answers without the widget is Wargaming redesigning its
 * home page, and from then on every week goes unrecorded with nothing in the
 * log but a warning. Said once on Discord, and once more when it is back.
 */
const missingWidget = createStallAlert({
  name: "portal-events-cron",
  keyPrefix: "portal-events",
});

/**
 * The regions no capture has reached since the top of the hour, which the
 * catch-up ticks ask again. Since December 2026 the shield answers Asia's
 * portal on most ticks from our addresses (and EU's on some), whatever the
 * pace, while it lets the same page through at other moments of the hour, so a
 * lost tick is worth two more tries rather than an hour's wait.
 *
 * Read from the table rather than kept in memory: the worker is redeployed by
 * every translation commit, several times a day, and a list held in the
 * process forgot the regions it was due to retry (EU and Asia lost the whole
 * hour of 2026-12-16 09:00 that way). A region whose widget is empty writes no
 * row and so is asked again too, which costs two requests an hour in a week
 * that has nothing on it.
 */
async function regionsBehind(now = new Date()): Promise<Region[]> {
  const hourStart = new Date(now);
  hourStart.setUTCMinutes(0, 0, 0);
  const behind = await Promise.all(
    REGIONS.map(async (region) => {
      const table = portalEventsByRegion[region];
      const [row] = await db.select({ seen: max(table.lastSeenAt) }).from(table);
      return !row?.seen || row.seen < hourStart ? [region] : [];
    }),
  );
  return behind.flat();
}

export async function captureAllPortalEvents(
  regions: readonly Region[] = REGIONS,
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  await Promise.all(
    regions.map(async (region) => {
      try {
        counts[region] = await capturePortalEvents(region);
        await missingWidget.recover(
          region,
          `✅ The ${region.toUpperCase()} portal's events widget is readable again.`,
        );
      } catch (err) {
        counts[region] = 0;
        // The bot shield twice in a row: a tick lost, not a page changed, so
        // it is logged, asked again later in the hour, and never announced as
        // the widget going away.
        if (err instanceof PortalChallengeError) {
          console.warn(`[portal-events-cron] ${err.message}, retried later this hour`);
          return;
        }
        if (err instanceof PortalCalendarMissingError) {
          // The alert is said once; the log says what the page was every time.
          console.warn(`[portal-events-cron] ${err.message}`);
          await missingWidget.announce(
            region,
            `⚠️ The ${region.toUpperCase()} portal home page no longer carries its events widget, so its calendar is not being recorded.`,
          );
          return;
        }
        console.error(`[portal-events-cron] ${region} failed:`, err);
      }
    }),
  );
  return counts;
}

/**
 * The tick and its catch-ups share one lock: two publishes at once would both
 * read an entry as not yet announced and post its card twice.
 */
let busy = false;
async function exclusive(fn: () => Promise<void>): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    await fn();
  } finally {
    busy = false;
  }
}

async function publish(): Promise<void> {
  // The widget first: an entry both sources carry is the widget's, and the
  // monthly pass skips whatever the widget already published.
  for (const line of [...(await publishPortalEvents()), ...(await publishMonthlyEvents())]) {
    console.log(`[portal-events-cron] ${line}`);
  }
}

/**
 * The capture runs everywhere, since it is an idempotent write of what the
 * portal shows. Publishing is production only, for the reason the changelog
 * crons give: `scheduleCron` skips the leader election in development, and a
 * dev machine holding the bot token would post to the community server itself.
 * Locally, `pnpm --filter @unicum.gg/worker publish-portal-events --dry`.
 */
export function startPortalEventsCron(): void {
  const publishing =
    process.env.NODE_ENV === "production" && portalEventsPublishingEnabled();
  if (
    scheduleCron("portal-events-cron", SCHEDULE, () =>
      exclusive(async () => {
        const counts = await captureAllPortalEvents();
        console.log("[portal-events-cron] captured", counts);
        // Before publishing, which links an article only once it answers.
        await Promise.all(
          REGIONS.map((region) =>
            checkMonthlyArticles(region).catch((err) =>
              console.error(`[portal-events-cron] ${region} article check failed:`, err),
            ),
          ),
        );
        if (publishing) await publish();
      }),
    )
  ) {
    console.log(
      `[portal-events-cron] scheduled (${SCHEDULE}), ${publishing ? "publishing to Discord" : "capture only"}`,
    );
  }
  scheduleCron("portal-events-catchup", CATCHUP_SCHEDULE, () =>
    exclusive(async () => {
      const behind = await regionsBehind();
      if (!behind.length) return;
      const counts = await captureAllPortalEvents(behind);
      console.log("[portal-events-catchup] captured", counts);
      if (publishing && Object.values(counts).some((count) => count > 0)) await publish();
    }),
  );
}

/**
 * The monthly articles change far less often than the widget (a month is
 * published once and gains an entry or two), so every six hours, off the hour
 * the widget capture holds.
 */
const MONTHLY_SCHEDULE = "37 */6 * * *";

/** Re-read the months around today for every region. */
export async function captureRecentMonthlyEvents(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  const months = monthsAround(new Date());
  await Promise.all(
    REGIONS.map(async (region) => {
      counts[region] = 0;
      for (const { year, month } of months) {
        try {
          counts[region] += (await captureMonthlyEvents(region, year, month)) ?? 0;
        } catch (err) {
          console.error(`[portal-monthly-cron] ${region} ${year}-${month} failed:`, err);
        }
      }
    }),
  );
  return counts;
}

export function startPortalMonthlyCron(): void {
  if (
    scheduleCron("portal-monthly-cron", MONTHLY_SCHEDULE, async () => {
      console.log("[portal-monthly-cron] captured", await captureRecentMonthlyEvents());
    })
  ) {
    console.log(`[portal-monthly-cron] scheduled (${MONTHLY_SCHEDULE})`);
  }
}
