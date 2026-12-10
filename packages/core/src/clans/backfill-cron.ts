import { and, asc, count, eq, isNull, lt, or, sql } from "drizzle-orm";
import { scheduleCron } from "@unicum.gg/core/cron/scheduler";
import { db } from "@unicum.gg/core/db";
import { clansByRegion, RegionCapability, regionsWith } from "@unicum.gg/shared";
import { type Region } from "@unicum.gg/wargaming";
import { recordClanGlobalMapSnapshot } from "./snapshots";
import { refreshClansByIdsBatch } from "./repository";
import { getClanMembersBatch } from "@unicum.gg/core/clans/members";
import { refreshClanEvents } from "./repository/events";
import { refreshClanMembers } from "./repository/members";
import { fetchClanGlobalMap } from "@unicum.gg/core/wargaming/wot/clans/globalmap";

const SCHEDULE = "* * * * * *";
const BATCH_SIZE_PER_REGION = 20;
const MIN_REFRESH_AGE_MS = 24 * 60 * 60 * 1000;
const REQUEST_DELAY_MS = 250;

/**
 * Schedules one independent cron per region. A slow region (G-Core timeouts
 * on EU portal calls) holds its own overlap guard but no longer blocks the
 * others, `clan-backfill-cron-na` and `clan-backfill-cron-asia` keep
 * draining at their own cadence.
 */
export function startClanBackfillCron(): void {
  for (const region of regionsWith(RegionCapability.Clans)) {
    const name = `clan-backfill-cron-${region}`;
    if (
      scheduleCron(name, SCHEDULE, async () => {
        await refreshDueClansForRegion(region);
      })
    ) {
      console.log(`[${name}] stale scan scheduled (${SCHEDULE})`);
    }
  }
}

export type ClanBackfillResult = {
  processed: number;
  succeeded: number;
  failed: number;
};

async function pickStaleForRegion(
  region: Region,
  cutoff: Date,
  limit: number,
): Promise<{ clanIds: number[]; staleCount: number }> {
  const clans = clansByRegion[region];
  // Disbanded clans are out: a WG clan id that has ended never comes back, so
  // re-asking changes nothing, and they are 770 of the 160,380 clans we hold
  // (584 EU, 137 NA, 49 Asia), each of which cost a slot of every sweep.
  const where = and(
    eq(clans.isDisbanded, false),
    or(isNull(clans.lastRefreshedAt), lt(clans.lastRefreshedAt, cutoff)),
  );
  const [rows, [{ staleCount }]] = await Promise.all([
    db
      .select({ id: clans.id })
      .from(clans)
      .where(where)
      .orderBy(asc(clans.lastRefreshedAt))
      .limit(limit),
    db.select({ staleCount: count() }).from(clans).where(where),
  ]);
  return {
    clanIds: rows.map((r) => Number(r.id)),
    staleCount: Number(staleCount),
  };
}

export async function refreshDueClansForRegion(
  region: Region,
): Promise<ClanBackfillResult> {
  const cutoff = new Date(Date.now() - MIN_REFRESH_AGE_MS);
  const { clanIds, staleCount } = await pickStaleForRegion(
    region,
    cutoff,
    BATCH_SIZE_PER_REGION,
  );
  if (clanIds.length === 0) return { processed: 0, succeeded: 0, failed: 0 };

  console.log(
    `[clan-backfill-cron-${region}] refreshing ${clanIds.length}/${staleCount}`,
  );

  const clans = clansByRegion[region];
  // `null` when the CALL failed, a Map when it answered, and the two must not
  // be conflated, which is the distinction `clan-refresh-cron` beside this one
  // already draws. A clan the call did not return is a ghost and belongs at the
  // back of the rotation; a call that never answered says nothing about any of
  // them, and stamping them spends their one slot of the day on a refusal that
  // had nothing to do with them. Measured on China, 2026-12-05: the shared
  // `demo` id refuses this batch once the realm's own traffic saturates it,
  // every tick reported `done: 0 ok, 20 failed`, and the stale pool fell
  // 82 -> 62 -> 42 as the cron ate its own work twenty clans at a time.
  const infos = await refreshClansByIdsBatch(region, clanIds).catch((err) => {
    console.error(`[clan-backfill-cron-${region}] batch info failed:`, err);
    return null;
  });
  if (!infos) {
    console.warn(
      `[clan-backfill-cron-${region}] batch info failed, leaving ${clanIds.length} clans due`,
    );
    return { processed: 0, succeeded: 0, failed: 0 };
  }

  // Rosters for the whole batch in ONE `clans/info` call, which is what
  // `getClanMembersBatch` was written for and what `clan-refresh-cron` already
  // does. Without it this loop fired one `clans/info` per clan ON TOP of the
  // info batch, twenty refusable calls a tick against that batch's one.
  // Measured on China, 2026-12-06: the batch answered (`done: 20 ok, 0 failed`)
  // while `members <id> failed: REQUEST_LIMIT_EXCEEDED` fired for most of its
  // clans, so each one was recorded as a success, stamped as refreshed, and
  // kept no roster at all. 5,953 of the 32,316 clans that can hold a roster sat
  // in that state, read every day and closing at eight an hour. The realm's
  // 40,849 rows are NOT that denominator, which is the reading to resist: 8,533
  // of them are disbanded and keep whatever roster they had, so they can never
  // be in it, and counting them understates the share as 14.6% where it was
  // 18.4%. On failure this stays null and each clan falls back to its own single
  // fetch, as the on-demand path does.
  const rosters = await getClanMembersBatch(region, clanIds).catch((err) => {
    console.error(`[clan-backfill-cron-${region}] batch members failed:`, err);
    return null;
  });

  let succeeded = 0;
  let failed = 0;

  for (const clanId of clanIds) {
    const info = infos.get(clanId);
    if (!info) {
      failed += 1;
      // A ghost: the batch DID answer and did not carry this clan, so there is
      // nothing to refresh and it goes to the back of the rotation. A disbanded
      // one was already marked by `refreshClansByIdsBatch` and the `where`
      // above will not pick it again. A batch that FAILED returned above
      // instead, with every one of its clans left due.
      await db
        .update(clans)
        .set({ lastRefreshedAt: sql`NOW()` })
        .where(eq(clans.id, clanId));
      continue;
    }
    try {
      await Promise.all([
        refreshClanMembers(region, clanId, rosters?.get(clanId)).catch((err) =>
          console.error(
            `[clan-backfill-cron-${region}] members ${clanId} failed:`,
            err,
          ),
        ),
        refreshClanEvents(region, clanId, 30).catch((err) =>
          console.error(
            `[clan-backfill-cron-${region}] events ${clanId} failed:`,
            err,
          ),
        ),
        // Global Map only. The Stronghold half moved to its own per-region cron
        // (`clans/stronghold-cron`): it lives on a different host with its own
        // budget, and riding here meant it inherited this loop's pace, which is
        // set by the 1 rps clan portal that members + events go through.
        fetchClanGlobalMap(region, clanId)
          .then((gm) => gm && recordClanGlobalMapSnapshot(region, clanId, gm))
          .catch((err) =>
            console.error(
              `[clan-backfill-cron-${region}] global map ${clanId} failed:`,
              err,
            ),
          ),
      ]);
      succeeded += 1;
    } catch (err) {
      console.error(`[clan-backfill-cron-${region}] ${clanId} failed:`, err);
      failed += 1;
    }
    await new Promise((r) => setTimeout(r, REQUEST_DELAY_MS));
  }

  console.log(
    `[clan-backfill-cron-${region}] done: ${succeeded} ok, ${failed} failed`,
  );
  return { processed: clanIds.length, succeeded, failed };
}
