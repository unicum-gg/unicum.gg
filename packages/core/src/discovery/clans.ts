import { inArray } from "drizzle-orm";
import { enqueueClanRefresh } from "@unicum.gg/core/clans/refresh-queue";
import { db } from "@unicum.gg/core/db";
import { clansByRegion } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

const CHUNK_SIZE = 500;

/**
 * Mark unknown clans for discovery so the refresh cron picks them up.
 * Already-known clans (present in the regional clans table) are skipped.
 * Enqueued at priority 0, user-initiated page hits sit above at priority 10.
 *
 * Returns how many ids it actually offered the queue, which is the count minus
 * the clans we already hold. It answered nothing before, so a caller walking a
 * whole id space could only report what it had handed over and not what was
 * new, and those two numbers differ by most of the walk.
 */
export async function discoverClans(
  region: Region,
  clanIds: number[],
): Promise<number> {
  if (clanIds.length === 0) return 0;
  const clans = clansByRegion[region];
  const unique = Array.from(new Set(clanIds));
  let enqueued = 0;

  for (let i = 0; i < unique.length; i += CHUNK_SIZE) {
    const chunk = unique.slice(i, i + CHUNK_SIZE);
    const existing = await db
      .select({ id: clans.id })
      .from(clans)
      .where(inArray(clans.id, chunk));
    const knownIds = new Set(existing.map((r) => Number(r.id)));
    const toQueue = chunk.filter((id) => !knownIds.has(id));
    if (toQueue.length === 0) continue;

    await enqueueClanRefresh(region, toQueue, { priority: 0 });
    enqueued += toQueue.length;
  }

  return enqueued;
}

/**
 * Fire-and-forget variant for use in hot paths.
 */
export function discoverClansBackground(
  region: Region,
  clanIds: number[],
): void {
  void discoverClans(region, clanIds).catch((err) =>
    console.error(`[discovery] discoverClans ${region} failed:`, err),
  );
}
