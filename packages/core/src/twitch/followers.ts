import { eq, isNotNull } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { streamers } from "@unicum.gg/shared";
import { getChannelFollowerTotal, isTwitchEnabled } from "./index";

const TWITCH_ID = /^\d+$/;

/**
 * Re-read every tracked channel's follower count, for the streamers board.
 *
 * One Helix call per channel (the endpoint takes one broadcaster), about two
 * hundred a day against a budget of 800 a minute. Run by the daily reconcile
 * cron, after it has realigned the ids, so a renamed channel is read under the
 * id it still has. A channel that fails keeps its last count, stamped with
 * when it was read, rather than being blanked by a blip.
 */
export async function refreshStreamerFollowers(): Promise<{
  read: number;
  failed: string[];
}> {
  const result = { read: 0, failed: [] as string[] };
  if (!isTwitchEnabled()) return result;
  const rows = await db
    .selectDistinct({ id: streamers.twitchUserId })
    .from(streamers)
    .where(isNotNull(streamers.twitchUserId));
  for (const { id } of rows) {
    if (!id || !TWITCH_ID.test(id)) continue;
    try {
      const total = await getChannelFollowerTotal(id);
      if (total == null) {
        result.failed.push(id);
        continue;
      }
      await db
        .update(streamers)
        .set({ followers: total, followersAt: new Date() })
        .where(eq(streamers.twitchUserId, id));
      result.read += 1;
    } catch (err) {
      console.warn(`[streamer-followers] ${id} failed:`, err);
      result.failed.push(id);
    }
  }
  return result;
}
