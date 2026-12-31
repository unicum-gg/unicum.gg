/**
 * How the viewers of a live WoT stream are sampled into
 * `streamer_live_samples`, pure so the cron's decisions are tested.
 */

/** One sample every five minutes, the server population's own interval. */
export const STREAMER_SAMPLE_INTERVAL_MS = 5 * 60 * 1000;

/** The window the streamers board's viewer columns cover. */
export const STREAMER_STATS_DAYS = 7;

/**
 * Whether sampling has run for the whole window yet: until it has, the
 * board's seven-day columns cover less than seven days and the page says so.
 */
export function samplingCoversWindow(
  since: Date | null,
  days: number = STREAMER_STATS_DAYS,
  now: number = Date.now(),
): boolean {
  return since != null && now - since.getTime() >= days * 86_400_000;
}

/**
 * Hours on air, from how many samples found the channel live: each sample
 * stands for one interval, so the figure is exact to the interval and no
 * finer, which is why it is rounded to a tenth of an hour.
 */
export function streamedHours(
  samples: number,
  intervalMs: number = STREAMER_SAMPLE_INTERVAL_MS,
): number {
  if (!(samples > 0)) return 0;
  return Math.round((samples * intervalMs) / 360_000) / 10;
}

/**
 * The instant a reading belongs to, floored to the interval so a tick that
 * runs twice, or a few seconds late, rewrites the same row instead of adding
 * one beside it.
 */
export function floorToSampleInterval(
  at: Date,
  intervalMs: number = STREAMER_SAMPLE_INTERVAL_MS,
): Date {
  return new Date(Math.floor(at.getTime() / intervalMs) * intervalMs);
}

export type LiveStreamReading = { userId: string; viewerCount: number };

export type LiveSampleRow = {
  twitchUserId: string;
  sampledAt: Date;
  viewers: number;
};

/**
 * The rows one reading writes: one per live channel, however many accounts
 * share it (a channel is one stream). A reading without a user id, or with a
 * count that is not a non-negative integer, is dropped rather than stored,
 * since a sample here can never be corrected afterwards.
 */
export function liveSampleRows(
  streams: LiveStreamReading[],
  at: Date,
): LiveSampleRow[] {
  const sampledAt = floorToSampleInterval(at);
  const byChannel = new Map<string, LiveSampleRow>();
  for (const s of streams) {
    if (!s.userId || !Number.isInteger(s.viewerCount) || s.viewerCount < 0) {
      continue;
    }
    byChannel.set(s.userId, {
      twitchUserId: s.userId,
      sampledAt,
      viewers: s.viewerCount,
    });
  }
  return [...byChannel.values()];
}

/**
 * The follower total out of a Helix `/channels/followers` answer. With an app
 * token the list comes back empty and only `total` is filled (measured on
 * 2026-12-31), so the total is all this reads; anything else is null rather
 * than a zero that would rank a channel as having nobody.
 */
export function followerTotal(json: unknown): number | null {
  if (typeof json !== "object" || json === null) return null;
  const total = (json as { total?: unknown }).total;
  return typeof total === "number" && Number.isInteger(total) && total >= 0
    ? total
    : null;
}
