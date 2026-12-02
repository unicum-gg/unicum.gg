import { asc, desc } from "drizzle-orm";
import { scheduleCron } from "@unicum.gg/core/cron/scheduler";
import { db } from "@unicum.gg/core/db";
import { clanRefreshQueueByRegion, RegionCapability, regionsWith } from "@unicum.gg/shared";
import { type Region } from "@unicum.gg/wargaming";
import { recordClanGlobalMapSnapshot, recordClanSnapshot } from "./snapshots";
import { dequeueClanRefresh } from "./refresh-queue";
import {
  RefreshSubject,
  recordRefreshLatency,
} from "@unicum.gg/core/refresh-metrics";
import { getClanMembersBatch } from "@unicum.gg/core/clans/members";
import { refreshClansByIdsBatch } from "./repository";
import { refreshClanEvents } from "./repository/events";
import { refreshClanMembers } from "./repository/members";
import {
  fetchClanSkirmishT11,
  fetchClanStronghold,
} from "@unicum.gg/core/wargaming/wot/clans/stronghold";
import { fetchClanGlobalMap } from "@unicum.gg/core/wargaming/wot/clans/globalmap";

// 10s tick, fast enough for user-initiated page visits to feel live, loose
// enough to coalesce bursts on the same clan into a single drain.
const SCHEDULE = "* * * * * *";
const BATCH_SIZE_PER_REGION = 5;
// Members + events are per-clan portal calls; throttle between them so we
// don't trip Wargaming's portal rate limit on a busy queue.
const REQUEST_DELAY_MS = 250;

/**
 * Schedules one independent cron per region so a backed-up region (G-Core
 * throttling on EU portal calls) can't starve the others.
 */
export function startClanRefreshCron(): void {
  for (const region of regionsWith(RegionCapability.Clans)) {
    const name = `clan-refresh-cron-${region}`;
    if (
      scheduleCron(name, SCHEDULE, async () => {
        await drainClanRefreshQueueForRegion(region);
      })
    ) {
      console.log(`[${name}] queue drain scheduled (${SCHEDULE})`);
    }
  }
}

async function pickEntriesForRegion(
  region: Region,
  limit: number,
): Promise<number[]> {
  const queue = clanRefreshQueueByRegion[region];
  const rows = await db
    .select({ clanId: queue.clanId })
    .from(queue)
    .orderBy(desc(queue.priority), asc(queue.queuedAt))
    .limit(limit);
  return rows.map((r) => Number(r.clanId));
}

export async function drainClanRefreshQueueForRegion(
  region: Region,
): Promise<void> {
  const clanIds = await pickEntriesForRegion(region, BATCH_SIZE_PER_REGION);
  if (clanIds.length === 0) return;

  let ok = 0;
  let failed = 0;

  // 1. Batched info upsert, single WG roundtrip + publish per clan.
  //
  // `null` when the CALL failed, a Map when it answered, and the two must not
  // be conflated. A clan the call did not return is a ghost and belongs out of
  // the queue; a call that never answered says nothing about any of them, so
  // dropping them deletes seed that only a re-seed can bring back. Measured on
  // China, 2026-12-02, where the shared `demo` id refuses `clans/info` once our
  // own player-side traffic saturates it: every pass discarded its five clans
  // (`drained 5 (0 ok, 5 failed)`), 225 an hour, and about 1,480 of a
  // 32,319-clan seed had already gone that way.
  const infos = await refreshClansByIdsBatch(region, clanIds).catch((err) => {
    console.error(`[clan-refresh-cron-${region}] batch info failed:`, err);
    return null;
  });
  if (!infos) {
    // Every clan stays queued for the next tick, and the roster call below is
    // not even attempted, since there is nothing to attach it to. The WG call
    // volume is unchanged either way (the limiter paces it); what changes is
    // that a refusal now costs a retry instead of a row.
    console.warn(
      `[clan-refresh-cron-${region}] batch info failed, leaving ${clanIds.length} clans queued`,
    );
    return;
  }

  // 1b. Rosters for the whole batch in ONE `clans/info` call, so a drain does
  // not fire one member fetch per clan on top of the info batch. On failure we
  // leave it null and each clan falls back to its own single fetch.
  const rosters = await getClanMembersBatch(region, clanIds).catch((err) => {
    console.error(`[clan-refresh-cron-${region}] batch members failed:`, err);
    return null;
  });

  // 2. Members + events per-clan (portal, rate-limited).
  for (const clanId of clanIds) {
    const info = infos.get(clanId);
    if (!info) {
      // A ghost: the batch DID answer and did not carry this clan, so there is
      // nothing to refresh and it leaves the queue. A batch that failed
      // returned above instead, with every one of its clans kept.
      failed += 1;
      await dequeueClanRefresh(region, clanId);
      continue;
    }
    const startedAt = Date.now();
    try {
      await Promise.all([
        refreshClanMembers(region, clanId, rosters?.get(clanId)).catch((err) =>
          console.error(
            `[clan-refresh-cron-${region}] members ${clanId} failed:`,
            err,
          ),
        ),
        refreshClanEvents(region, clanId, 30).catch((err) =>
          console.error(
            `[clan-refresh-cron-${region}] events ${clanId} failed:`,
            err,
          ),
        ),
        // A real visitor is waiting on this one, so both halves are fetched now
        // rather than left to their crons. `recordClanSnapshot` reschedules the
        // clan's next cadence sample, so this does not cause a double fetch.
        //
        // The two WRITES are sequential even though the fetches are not. Each one
        // inserts a row carrying the other half forward from the latest row it
        // reads, so running them concurrently makes them read the same baseline
        // and race: whichever commits last wins `ORDER BY taken_at DESC`, and if
        // that is the Global Map write it buries the Stronghold sample under the
        // stale values it copied. The visitor who triggered the refresh would see
        // nothing change until the next cadence tick.
        Promise.all([
          fetchClanStronghold(region, clanId),
          fetchClanGlobalMap(region, clanId),
          fetchClanSkirmishT11(region, [clanId]),
        ])
          .then(async ([sh, gm, t11]) => {
            await recordClanSnapshot(region, clanId, sh, t11.get(clanId));
            if (gm) await recordClanGlobalMapSnapshot(region, clanId, gm);
          })
          .catch((err) =>
            console.error(
              `[clan-refresh-cron-${region}] snapshot ${clanId} failed:`,
              err,
            ),
          ),
      ]);
      ok += 1;
      // Processing wall-time of this clan's refresh (portal calls incl.
      // rate-limiter waits), the signal driving the clan-page refresh ETA.
      recordRefreshLatency(RefreshSubject.Clan, region, Date.now() - startedAt);
    } catch (err) {
      failed += 1;
      console.error(`[clan-refresh-cron-${region}] ${clanId} failed:`, err);
    }
    await dequeueClanRefresh(region, clanId);
    await new Promise((r) => setTimeout(r, REQUEST_DELAY_MS));
  }

  console.log(
    `[clan-refresh-cron-${region}] drained ${clanIds.length} (${ok} ok, ${failed} failed)`,
  );
}
