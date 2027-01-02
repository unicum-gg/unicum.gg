import { and, asc, count, eq, sql } from "drizzle-orm";
import { scheduleCron } from "@unicum.gg/core/cron/scheduler";
import { db } from "@unicum.gg/core/db";
import {
  clanCadenceSecsSql,
  clanDueAtSql,
  clansByRegion,
  clanGlobalMapDueAt,
  isClanEventsDue,
  isClanPortalDue,
  RegionCapability,
  regionsWith,
} from "@unicum.gg/shared";
import { type Region } from "@unicum.gg/wargaming";
import { recordClanGlobalMapSnapshot } from "./snapshots";
import { refreshClansByIdsBatch } from "./repository";
import { readClanHalves } from "./portal-halves";
import { getClanMembersBatch } from "@unicum.gg/core/clans/members";
import { refreshClanEvents } from "./repository/events";
import { refreshClanMembers } from "./repository/members";
import { fetchClanGlobalMap } from "@unicum.gg/core/wargaming/wot/clans/globalmap";

const SCHEDULE = "* * * * * *";
const BATCH_SIZE_PER_REGION = 20;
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
  limit: number,
): Promise<{
  clanIds: number[];
  portalDueIds: number[];
  eventsDueIds: number[];
  globalMapDueIds: number[];
  staleCount: number;
  headOverdueCycles: number;
}> {
  const clans = clansByRegion[region];
  const dueAt = clanDueAtSql(clans.lastRefreshedAt, clans.membersCount);
  // Disbanded clans are out: a WG clan id that has ended never comes back, so
  // re-asking changes nothing, and they are 770 of the 160,380 clans we hold
  // (584 EU, 137 NA, 49 Asia), each of which cost a slot of every sweep.
  //
  // What used to be a flat `last_refreshed_at < now() - 24h` is now the clan's
  // OWN due date, so the cutoff and the ordering come from one expression. They
  // have to: ordered by `last_refreshed_at` alone, a tiered rotation hands the
  // head of the queue to the one-member clans for ever, since the longest
  // cadence makes them the stalest rows by construction. Ordered by how overdue
  // each clan is against its own cadence, a 30+ clan that has waited 25 hours
  // outranks a solo clan that has waited thirteen days.
  const where = and(eq(clans.isDisbanded, false), sql`${dueAt} <= NOW()`);
  const [rows, [{ staleCount }]] = await Promise.all([
    db
      .select({
        id: clans.id,
        // Read here rather than asked for per clan: the claim already touches
        // the row, so deciding the two portal halves costs the rotation nothing.
        portalRefreshedAt: clans.portalRefreshedAt,
        eventsRefreshedAt: clans.eventsRefreshedAt,
        globalMapDueAt: clans.globalMapDueAt,
        // How far past its own due date this clan is, as a multiple of its own
        // cadence. Free here, because the claim is already ordered by due date,
        // so the head row answers for the front of the queue with no second
        // aggregate over 140,000 rows once a second.
        //
        // The HEAD rather than the realm's worst ratio, and the two differ: the
        // queue is ordered by how far past due a clan is in absolute time,
        // which is the right order to read in, while the largest ratio belongs
        // to whichever long-cadence clan has slipped furthest and is not what
        // the realm is about to read. What this says is "the clan we are
        // reading now is N cycles late", which is the figure that moves when a
        // rotation starts losing ground.
        //
        // A multiple rather than an age, which is the whole lesson of the
        // 2026-12-13 reversal: "oldest past 25h" was carried over unexamined
        // from the flat-24h world into the tiered one, where it means nothing.
        // The oldest CN clan had five members, so its cadence is 96h and its
        // 25h was healthy. Against its own cadence a clan either has or has not
        // missed a cycle, whatever bucket it sits in, and that reads the same
        // on every realm.
        headOverdueCycles: sql<number>`EXTRACT(epoch FROM NOW() - (${dueAt})) / ${clanCadenceSecsSql(clans.membersCount)}`,
      })
      .from(clans)
      .where(where)
      .orderBy(asc(dueAt))
      .limit(limit),
    db.select({ staleCount: count() }).from(clans).where(where),
  ]);
  return {
    clanIds: rows.map((r) => Number(r.id)),
    portalDueIds: rows
      .filter((r) => isClanPortalDue(r.portalRefreshedAt))
      .map((r) => Number(r.id)),
    eventsDueIds: rows
      .filter((r) => isClanEventsDue(r.eventsRefreshedAt))
      .map((r) => Number(r.id)),
    globalMapDueIds: rows
      .filter((r) => r.globalMapDueAt.getTime() <= Date.now())
      .map((r) => Number(r.id)),
    staleCount: Number(staleCount),
    headOverdueCycles: rows.length > 0 ? Number(rows[0].headOverdueCycles) : 0,
  };
}

export async function refreshDueClansForRegion(
  region: Region,
): Promise<ClanBackfillResult> {
  const {
    clanIds,
    portalDueIds,
    eventsDueIds,
    globalMapDueIds,
    staleCount,
    headOverdueCycles,
  } = await pickStaleForRegion(region, BATCH_SIZE_PER_REGION);
  if (clanIds.length === 0) return { processed: 0, succeeded: 0, failed: 0 };

  // `staleCount` is clans past their OWN due date and nothing else, which is
  // the realm's honest backlog, and the cycles figure beside it says how far
  // the front of the queue has slipped. Together they are the reversal condition for
  // anything sharing this realm's credential: a sweep that is starving the
  // rotation shows up here as a backlog that grows and a worst case past one
  // whole extra cycle, where a sweep merely being paced by the key leaves both
  // flat. Judge a change to this realm's load on these two and never on a bare
  // age.
  console.log(
    `[clan-backfill-cron-${region}] refreshing ${clanIds.length}/${staleCount}, ` +
      `${portalDueIds.length} on the portal, ${eventsDueIds.length} on events and ` +
      `${globalMapDueIds.length} on the global map, ` +
      `head ${headOverdueCycles.toFixed(2)}x its own cadence`,
  );

  const clans = clansByRegion[region];
  // The split itself lives in `clans/portal-halves`, pure and transport-free so
  // its cases can be proved without a database: which half pays the portal, and
  // the distinction between a clan that answered absent and a clan whose call
  // was refused.
  const { infos, read } = await readClanHalves(
    clanIds,
    portalDueIds,
    (ids, skipPortal) => refreshClansByIdsBatch(region, ids, { skipPortal }),
    (ids, skipPortal, err) =>
      console.error(
        `[clan-backfill-cron-${region}] batch info failed for ${ids.length} ` +
          `clans (portal ${skipPortal ? "skipped" : "read"}):`,
        err,
      ),
  );
  if (read.length === 0) {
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

  const eventsDue = new Set(eventsDueIds);
  const globalMapDue = new Set(globalMapDueIds);
  let succeeded = 0;
  let failed = 0;

  for (const clanId of read) {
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
        // The feed is the rotation's dearest portal call, one request per clan
        // per cycle, so it runs on `CLAN_EVENTS_CADENCE_MS` rather than every
        // time. A clan somebody opens has it pulled by their own view through
        // `/enqueue` and the on-demand drain, which stamps the same column, so
        // what this serves is the clans nobody opens.
        eventsDue.has(clanId)
          ? refreshClanEvents(region, clanId, 30).catch((err) =>
              console.error(
                `[clan-backfill-cron-${region}] events ${clanId} failed:`,
                err,
              ),
            )
          : Promise.resolve(),
        // Global Map only. The Stronghold half moved to its own per-region cron
        // (`clans/stronghold-cron`): it lives on a different host with its own
        // budget, and riding here meant it inherited this loop's pace.
        //
        // On its own due date, because 95.4% of these calls came back empty
        // (see `CLAN_GLOBAL_MAP_CADENCE_MS`) on the documented-API bucket the
        // snapshot pipeline holds continuously. A clan that answers WITH a
        // record is stamped due at once and so keeps its call every cycle; one
        // that answers with nothing waits a fortnight; one that does not answer
        // at all does not move, because a realm-wide outage reads exactly like
        // an empty record from here and must never bank a fortnight's silence.
        globalMapDue.has(clanId)
          ? fetchClanGlobalMap(region, clanId)
              .then(async (gm) => {
                if (gm) await recordClanGlobalMapSnapshot(region, clanId, gm);
                const dueAt = clanGlobalMapDueAt(gm);
                if (dueAt) {
                  await db
                    .update(clans)
                    .set({ globalMapDueAt: dueAt })
                    .where(eq(clans.id, clanId));
                }
              })
              .catch((err) =>
                console.error(
                  `[clan-backfill-cron-${region}] global map ${clanId} failed:`,
                  err,
                ),
              )
          : Promise.resolve(),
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
  return { processed: read.length, succeeded, failed };
}
