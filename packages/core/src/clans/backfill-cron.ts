import { and, asc, count, eq, sql } from "drizzle-orm";
import { scheduleCron } from "@unicum.gg/core/cron/scheduler";
import { db } from "@unicum.gg/core/db";
import {
  CLAN_BUCKETS_BY_SIZE,
  CLAN_CADENCE_MS,
  clansByRegion,
  RegionCapability,
  regionsWith,
} from "@unicum.gg/shared";
import { type Region } from "@unicum.gg/wargaming";
import { recordClanGlobalMapSnapshot } from "./snapshots";
import { refreshClansByIdsBatch } from "./repository";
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

/**
 * The instant each clan is next due, as SQL.
 *
 * GENERATED from `CLAN_BUCKETS_BY_SIZE` and `CLAN_CADENCE_MS` rather than
 * written out beside them, so the thresholds have one definition. The branches
 * are emitted in the policy's own descending order, which is what makes the
 * first matching `when` the right bucket.
 *
 * `coalesce(..., 'epoch')` is what carries the "never read" state the policy
 * deliberately has no bucket for: a clan reaches this table with a null
 * `last_refreshed_at` whenever something queued it without reading it, and the
 * epoch plus any cadence is still long past, so it sorts to the head of the
 * claim and is read once at full priority. Left as null it would sort LAST
 * under `ASC` (Postgres defaults to NULLS LAST) and a clan nobody had read yet
 * would be the final thing the realm ever read.
 *
 * The id-space walk no longer arrives that way, which is the point of it
 * writing rather than queueing: it stamps the clan as read, so the member count
 * it just learned schedules the first PORTAL read instead of the walk's output
 * landing at the head of the queue 116,426 clans deep.
 *
 * The member counts are bound as parameters and the cadences go through
 * `make_interval`, so nothing here is string-built SQL.
 */
function clanDueAtSql(clans: (typeof clansByRegion)[Region]) {
  const branches = CLAN_BUCKETS_BY_SIZE.map(
    ({ bucket, minMembers }) =>
      sql`when ${clans.membersCount} >= ${minMembers} then make_interval(secs => ${
        CLAN_CADENCE_MS[bucket] / 1000
      })`,
  );
  return sql`coalesce(${clans.lastRefreshedAt}, 'epoch') + (case ${sql.join(
    branches,
    sql` `,
  )} end)`;
}

/**
 * The clan's own cadence in seconds, generated from the same record
 * `clanDueAtSql` reads so the two cannot disagree about which bucket a roster
 * falls in.
 */
function clanCadenceSecsSql(clans: (typeof clansByRegion)[Region]) {
  const branches = CLAN_BUCKETS_BY_SIZE.map(
    ({ bucket, minMembers }) =>
      sql`when ${clans.membersCount} >= ${minMembers} then ${CLAN_CADENCE_MS[bucket] / 1000}::numeric`,
  );
  return sql`case ${sql.join(branches, sql` `)} end`;
}

async function pickStaleForRegion(
  region: Region,
  limit: number,
): Promise<{
  clanIds: number[];
  staleCount: number;
  headOverdueCycles: number;
}> {
  const clans = clansByRegion[region];
  const dueAt = clanDueAtSql(clans);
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
        headOverdueCycles: sql<number>`EXTRACT(epoch FROM NOW() - (${dueAt})) / (${clanCadenceSecsSql(clans)})`,
      })
      .from(clans)
      .where(where)
      .orderBy(asc(dueAt))
      .limit(limit),
    db.select({ staleCount: count() }).from(clans).where(where),
  ]);
  return {
    clanIds: rows.map((r) => Number(r.id)),
    staleCount: Number(staleCount),
    headOverdueCycles: rows.length > 0 ? Number(rows[0].headOverdueCycles) : 0,
  };
}

export async function refreshDueClansForRegion(
  region: Region,
): Promise<ClanBackfillResult> {
  const { clanIds, staleCount, headOverdueCycles } = await pickStaleForRegion(
    region,
    BATCH_SIZE_PER_REGION,
  );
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
    `[clan-backfill-cron-${region}] refreshing ${clanIds.length}/${staleCount}, head ${headOverdueCycles.toFixed(2)}x its own cadence`,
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
