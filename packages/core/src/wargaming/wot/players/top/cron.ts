import { and, eq } from "drizzle-orm";
import {
  playerPeriodRatingsByRegion,
  playerRatingsByRegion,
  RATING_METRICS,
  RegionCapability,
  regionsWith,
  topPlayersByRegion,
} from "@unicum.gg/shared";
import { scheduleCron } from "@unicum.gg/core/cron/scheduler";
import { recomputeMarksLanguages } from "@unicum.gg/core/players/mark-languages";
import { refreshPlayerLanguages } from "@unicum.gg/core/languages/player-languages";
import { recomputeClanlessPlayers } from "@unicum.gg/core/recruitment/clanless-pool";
import { seedIfEmpty } from "@unicum.gg/core/recruitment/seed";
import { db } from "@unicum.gg/core/db";
import { type Region } from "@unicum.gg/wargaming";
import { computeTopPlayersAllMetrics, TopPlayersPeriod } from ".";
import { recomputePlayerRatings } from "./ratings";
import { recomputePlayerPeriodRatings } from "./period-ratings";

const SCHEDULE = "0 * * * *";
// What the home panels read. The /players boards for the recent windows read
// `*_player_period_ratings`, which holds every eligible account.
const TOP_N = 30;
const PERIODS: TopPlayersPeriod[] = [
  TopPlayersPeriod.Day,
  TopPlayersPeriod.Week,
  TopPlayersPeriod.Month,
  TopPlayersPeriod.Overall,
];

export function startTopPlayersCron(): void {
  if (
    scheduleCron("top-players cron", SCHEDULE, async () => {
      await refreshAll();
    })
  ) {
    console.log(`[top-players cron] scheduled (${SCHEDULE})`);
    void runInitialIfEmpty();
  }
}

async function runInitialIfEmpty(): Promise<void> {
  try {
    for (const region of regionsWith(RegionCapability.Players)) {
      const table = topPlayersByRegion[region];
      const existing = await db
        .select({ rank: table.rank })
        .from(table)
        .limit(1);
      if (existing.length === 0) {
        console.log(
          `[top-players cron] ${region} empty, running initial refresh`,
        );
        await refreshRegion(region);
        continue;
      }
      // The top-30 board may already be seeded from a prior deploy while the
      // materialized ratings table was just added — seed it independently so
      // the by-language board doesn't return empty until the next hourly tick.
      const ratings = playerRatingsByRegion[region];
      const hasRatings = await db
        .select({ accountId: ratings.accountId })
        .from(ratings)
        .limit(1);
      if (hasRatings.length === 0) {
        console.log(`[top-players cron] ${region} ratings empty, seeding`);
        try {
          await refreshLanguages(region);
          const sync = await recomputePlayerRatings(region);
          console.log(
            `[top-players cron] ${region}/ratings seeded: ${sync?.changed ?? 0} rows`,
          );
        } catch (err) {
          console.error(
            `[top-players cron] ${region}/ratings seed failed:`,
            err,
          );
        }
      }
      // Same for the recent windows' pool, or the 24h/7d/30d boards on
      // /players answer empty until the next hourly tick after a deploy.
      const periodRatings = playerPeriodRatingsByRegion[region];
      const hasPeriodRatings = await db
        .select({ accountId: periodRatings.accountId })
        .from(periodRatings)
        .limit(1);
      if (hasPeriodRatings.length === 0) {
        console.log(
          `[top-players cron] ${region} period ratings empty, seeding`,
        );
        try {
          // Uncapped: an empty table has no previous answer to carry.
          const n = await recomputePlayerPeriodRatings(region, Infinity);
          console.log(
            `[top-players cron] ${region}/period-ratings seeded: ${n} rows`,
          );
        } catch (err) {
          console.error(
            `[top-players cron] ${region}/period-ratings seed failed:`,
            err,
          );
        }
      }
      // And the clanless board's pool, added after both.
      await seedIfEmpty("top-players cron", region, "clanless");
    }
  } catch (err) {
    console.error("[top-players cron] initial refresh failed:", err);
  }
}

async function refreshAll(): Promise<void> {
  for (const region of regionsWith(RegionCapability.Players)) {
    await refreshRegion(region);
  }
}

/**
 * Recompute + store one leaderboard period for a region (all metrics). Exported
 * so a one-off (e.g. seeding a newly-added period before the next cron tick) can
 * trigger it directly. Returns the per-metric row counts. */
export async function recomputeTopPlayersPeriod(
  region: Region,
  period: TopPlayersPeriod,
): Promise<number[]> {
  const table = topPlayersByRegion[region];
  const allMetrics = await computeTopPlayersAllMetrics(region, period, TOP_N);
  const counts: number[] = [];
  await db.transaction(async (tx) => {
    for (const metric of RATING_METRICS) {
      const results = allMetrics[metric];
      counts.push(results.length);
      await tx
        .delete(table)
        .where(and(eq(table.metric, metric), eq(table.period, period)));
      if (results.length === 0) continue;
      await tx.insert(table).values(
        results.map((r, i) => ({
          metric,
          period,
          rank: i + 1,
          accountId: r.account_id,
          nickname: r.nickname,
          clanTag: r.clan_tag,
          clanColor: r.clan_color,
          battles: r.battles,
          value: r.wnx.toString(),
        })),
      );
    }
  });
  return counts;
}

async function refreshLanguages(region: Region): Promise<void> {
  try {
    const start = Date.now();
    const pass = await refreshPlayerLanguages(region);
    console.log(
      `[top-players cron] ${region}/languages (${pass.full ? "full" : "incremental"}): ${
        pass.written
      } written, ${pass.dropped} dropped in ${Date.now() - start}ms`,
    );
  } catch (err) {
    console.error(`[top-players cron] ${region}/languages failed:`, err);
  }
}

async function refreshRegion(region: Region): Promise<void> {
  for (const period of PERIODS) {
    try {
      const start = Date.now();
      const counts = await recomputeTopPlayersPeriod(region, period);
      console.log(
        `[top-players cron] ${region}/${period}: ${counts.join("+")} in ${
          Date.now() - start
        }ms`,
      );
    } catch (err) {
      console.error(`[top-players cron] ${region}/${period} failed:`, err);
    }
  }
  // Every account's languages first, which the lifetime board below is built
  // from: the histories rewritten since the last tick, or everything once a
  // day. A failure is logged and the board is rebuilt from the languages as
  // they stood, which is the previous hour's answer rather than none.
  await refreshLanguages(region);
  // Materialize the lifetime language board so it reads a cheap indexed table
  // instead of joining a million players to their languages per request.
  try {
    const start = Date.now();
    const sync = await recomputePlayerRatings(region);
    console.log(
      sync
        ? `[top-players cron] ${region}/ratings (${sync.full ? "full" : "incremental"}): ${
            sync.changed
          } changed, ${sync.dropped} dropped in ${Date.now() - start}ms`
        : `[top-players cron] ${region}/ratings: languages not filled yet, kept`,
    );
  } catch (err) {
    console.error(`[top-players cron] ${region}/ratings failed:`, err);
  }
  // Every account the recent windows rank, with the same inference, so the
  // /players board can be read over 24h/7d/30d and still filter by language.
  try {
    const start = Date.now();
    const n = await recomputePlayerPeriodRatings(region);
    console.log(
      `[top-players cron] ${region}/period-ratings: ${n} rows in ${
        Date.now() - start
      }ms`,
    );
  } catch (err) {
    console.error(`[top-players cron] ${region}/period-ratings failed:`, err);
  }
  // The same inference for the Marks of Excellence board, which the table above
  // cannot serve: it only holds accounts with ten thousand battles, and
  // three-marking half a garage does not oblige a player to have them. It rides this tick rather than a cron of its own
  // because it answers the same question about the same accounts, from the same
  // clan history, and two leases would learn it twice.
  try {
    const start = Date.now();
    const n = await recomputeMarksLanguages(region);
    console.log(
      `[top-players cron] ${region}/marks-languages: ${n} rows in ${
        Date.now() - start
      }ms`,
    );
  } catch (err) {
    console.error(`[top-players cron] ${region}/marks-languages failed:`, err);
  }
  // The clanless board's pool, which needs the same clan history read for its
  // languages and nothing this pass computed, so its place in the order is only
  // about sharing the lease.
  try {
    const start = Date.now();
    const n = await recomputeClanlessPlayers(region);
    console.log(
      `[top-players cron] ${region}/clanless: ${n} rows in ${Date.now() - start}ms`,
    );
  } catch (err) {
    console.error(`[top-players cron] ${region}/clanless failed:`, err);
  }
}
