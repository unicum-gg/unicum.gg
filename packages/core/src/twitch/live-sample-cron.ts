import { sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { liveSampleRows, streamerLiveSamples, streamers } from "@unicum.gg/shared";
import { scheduleCron } from "@unicum.gg/core/cron/scheduler";
import { getWotStreamsByLogin, isTwitchEnabled } from "./index";

/** Every five minutes, the interval `floorToSampleInterval` floors to. */
const SCHEDULE = "*/5 * * * *";

/**
 * Record how many people are watching each tracked streamer's WoT stream.
 *
 * The live poller asks Twitch the same question every five seconds and keeps
 * nothing, so without this the board could never say how long or to how many
 * a streamer streams. Its own tick rather than a side effect of the poller,
 * so the write is leader-elected like every other cron and runs once per
 * deployment. A failed read writes nothing: an hour missing reads as unknown,
 * where zeroes would read as streams nobody watched.
 */
export async function sampleStreamerViewers(at = new Date()): Promise<number> {
  if (!isTwitchEnabled()) return 0;
  const logins = await db
    .selectDistinct({ login: streamers.twitchLogin })
    .from(streamers);
  if (logins.length === 0) return 0;
  const live = await getWotStreamsByLogin(logins.map((r) => r.login));
  const rows = liveSampleRows(live, at);
  if (rows.length === 0) return 0;
  await db
    .insert(streamerLiveSamples)
    .values(rows)
    .onConflictDoUpdate({
      target: [streamerLiveSamples.twitchUserId, streamerLiveSamples.sampledAt],
      set: { viewers: sql`excluded.viewers` },
    });
  return rows.length;
}

export function startStreamerLiveSampleCron(): void {
  if (!isTwitchEnabled()) {
    console.log("[streamer-live-sample] Twitch not configured, not scheduling");
    return;
  }
  scheduleCron("streamer-live-sample-cron", SCHEDULE, async () => {
    await sampleStreamerViewers();
  });
}
