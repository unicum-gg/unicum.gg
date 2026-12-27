import { and, eq, notInArray, sql } from "drizzle-orm";
import {
  TIER_FLOORS,
  TOP_PLAYERS_MIN_BATTLES,
  type TierFloor,
  type TankSnapshot,
  type VehicleMeta,
  type WN8Expected,
  type WNXExpected,
  computeAvgTier,
  computeWN7,
  computeWN8,
  computeWNX,
  playerTierWindowRatingsByRegion,
  tankSnapshotsByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import type { TankStats } from "@unicum.gg/core/wargaming/wot/tanks";
import { TopPlayersPeriod } from "@unicum.gg/core/wargaming/wot/players/top/period";
import type { Region } from "@unicum.gg/wargaming";
import { tankPeriod } from "./tank-periods";

/** What a rating over a set of battles needs besides the battles. */
export type RatingContext = {
  encyclopedia: Record<string, VehicleMeta>;
  wn8Expected: Map<number, WN8Expected>;
  wnxExpected: Map<number, WNXExpected>;
  wn8Fallback: Map<string, WN8Expected>;
};

export type WindowRating = {
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  battles: number | null;
  wins: number | null;
};

export type RecentWindow = Exclude<TopPlayersPeriod, TopPlayersPeriod.Overall>;

/** One window's ratings: over every battle, and over the battles at or above
 * each tier floor the recent boards rank by. */
export type WindowRatings = {
  all: WindowRating;
  byFloor: Record<TierFloor, WindowRating>;
};

const DAY_MS = 24 * 60 * 60 * 1000;

const WINDOW_MS: Record<RecentWindow, number> = {
  [TopPlayersPeriod.Day]: DAY_MS,
  [TopPlayersPeriod.Week]: 7 * DAY_MS,
  [TopPlayersPeriod.Month]: 30 * DAY_MS,
};

const RECENT_WINDOWS = Object.keys(WINDOW_MS) as RecentWindow[];

const EMPTY: WindowRating = { wn7: null, wn8: null, wnx: null, battles: null, wins: null };

/**
 * Rate a set of per-vehicle battle counts (a window's diff).
 */
export function rateTanks(recent: TankStats[], ctx: RatingContext): WindowRating {
  if (recent.length === 0) return EMPTY;
  const wnx = computeWNX(recent, ctx.wnxExpected);
  const wn8 = computeWN8(recent, ctx.wn8Expected, ctx.encyclopedia, ctx.wn8Fallback);
  // WN7 needs aggregate stats and the average tier over the same battles.
  const agg = recent.reduce(
    (acc, t) => {
      acc.battles += t.all.battles;
      acc.wins += t.all.wins;
      acc.frags += t.all.frags;
      acc.damageDealt += t.all.damage_dealt;
      acc.spotted += t.all.spotted;
      acc.droppedCapturePoints += t.all.dropped_capture_points;
      return acc;
    },
    { battles: 0, wins: 0, frags: 0, damageDealt: 0, spotted: 0, droppedCapturePoints: 0 },
  );
  const wn7 =
    agg.battles > 0 ? computeWN7(agg, computeAvgTier(recent, ctx.encyclopedia)) : null;
  // The wins are kept beside the battles they were counted with, rather than
  // consumed by WN7 and dropped: a window's win rate is `wins / battles` over
  // the SAME diff, and recovering it later means either a second pass over the
  // snapshots or a different window, which is how a recent win rate ends up
  // disagreeing with the recent rating printed beside it.
  return { wn7, wn8, wnx, battles: agg.battles, wins: agg.wins };
}

type BaselineRow = {
  tank_id: number;
  battles: number;
  wins: number;
  damage_dealt: number;
  spotted: number;
  frags: number;
  dropped_capture_points: number;
  radio_assisted_damage: number;
  track_assisted_damage: number;
  xp: number;
  mark_of_mastery: number | null;
  taken_at: Date | string;
  in_24h: boolean;
  in_7d: boolean;
  in_30d: boolean;
};

/**
 * What a player fought in each vehicle over each of the three windows, from ONE
 * read of their snapshots.
 *
 * Per window and per tank the baseline is the newest row older than that
 * window's cutoff or, for a player tracked for less than the window, the newest
 * row of their first fetch (everything within a minute of their oldest row,
 * since one fetch writes in chunks). A tank with neither was first played
 * inside the window and all of its battles count. The old rule fell through to
 * each tank's own oldest row, which dropped those battles from the boards and
 * the clan columns. Same rule as the profile's period columns (see
 * `loadPlayerInitialData`) and the same diff (`tankPeriod`), so a board and the
 * profile count the same battles.
 *
 * **One statement rather than one per window**, which is the whole of this
 * function's shape. The three asked the same question of the same rows with
 * three different cutoffs, so each read the player's entire snapshot range
 * again: measured over the 9.5 days to 2026-12-27 that was 21,644,401 calls at
 * 17ms, 104 core-hours of the database's 1,831, from a background pass that
 * already runs about 26 times a second. Ranked once by `(tank_id, taken_at
 * DESC, battles DESC)` and each window's baseline is then the FIRST rank its
 * predicate accepts, which is the same row the per-window `DISTINCT ON` picked
 * and costs no further sort.
 *
 * `lastBattleAt` is Wargaming's `last_battle_time` for the account: every
 * window that opens after it is empty without asking the snapshots at all, and
 * when that is true of the longest one there is nothing to read.
 */
async function windowBaselines(
  region: Region,
  playerId: number,
  lastBattleAt: Date | null,
): Promise<Record<RecentWindow, Map<number, TankSnapshot> | null>> {
  // Null and empty are not the same answer. Null is a window that opened after
  // the account's last battle, so nothing was fought in it. Empty is a window
  // no snapshot predates, where every battle on every vehicle is inside it:
  // `tankPeriod` reads a tank with no baseline as first played in the window
  // and counts all of it, which is the rule the profile's columns follow.
  const out = {} as Record<RecentWindow, Map<number, TankSnapshot> | null>;
  for (const w of RECENT_WINDOWS) out[w] = null;
  const now = Date.now();
  const cutoff = (w: RecentWindow) => new Date(now - WINDOW_MS[w]);
  // A bare `Date` in a raw `sql` template reaches postgres.js as a parameter it
  // has no column type to serialise against, and it throws rather than binding
  // (the query builder this replaced inferred the type from the column). The
  // cast is what gives it one.
  const at = (w: RecentWindow) =>
    sql`${cutoff(w).toISOString()}::timestamptz`;
  // An account whose last battle is older than the window fought nothing in
  // it, whatever the snapshots say. The diff alone cannot know that: a vehicle
  // row stamped after the account's last player snapshot (a later fetch that
  // found the same battles) becomes the baseline only once it is older than the
  // cutoff, so for a while the battles before it read as inside the window, and
  // the hourly refresh, which is triggered by player snapshots, never comes
  // back to correct it.
  const open = RECENT_WINDOWS.filter(
    (w) => !lastBattleAt || lastBattleAt >= cutoff(w),
  );
  for (const w of open) out[w] = new Map();
  if (open.length === 0) return out;

  const tankSnapshots = tankSnapshotsByRegion[region];
  const rows = (await db.execute(sql`
    WITH base AS (
      SELECT tank_id, battles, wins, damage_dealt, spotted, frags,
             dropped_capture_points, radio_assisted_damage,
             track_assisted_damage, xp, mark_of_mastery, taken_at,
             taken_at <= min(taken_at) OVER () + interval '1 minute'
               AS first_fetch
      FROM ${tankSnapshots}
      WHERE player_id = ${playerId}
    ),
    ranked AS (
      SELECT *, row_number() OVER (
               PARTITION BY tank_id ORDER BY taken_at DESC, battles DESC
             ) AS rn
      FROM base
    ),
    picks AS (
      SELECT tank_id,
             min(rn) FILTER (
               WHERE taken_at < ${at(TopPlayersPeriod.Day)} OR first_fetch
             ) AS rn_24h,
             min(rn) FILTER (
               WHERE taken_at < ${at(TopPlayersPeriod.Week)} OR first_fetch
             ) AS rn_7d,
             min(rn) FILTER (
               WHERE taken_at < ${at(TopPlayersPeriod.Month)} OR first_fetch
             ) AS rn_30d
      FROM ranked
      GROUP BY tank_id
    )
    SELECT r.tank_id, r.battles, r.wins, r.damage_dealt, r.spotted, r.frags,
           r.dropped_capture_points, r.radio_assisted_damage,
           r.track_assisted_damage, r.xp, r.mark_of_mastery, r.taken_at,
           r.rn = p.rn_24h AS in_24h,
           r.rn = p.rn_7d  AS in_7d,
           r.rn = p.rn_30d AS in_30d
    FROM ranked r
    INNER JOIN picks p ON p.tank_id = r.tank_id
    WHERE r.rn IN (p.rn_24h, p.rn_7d, p.rn_30d)
  `)) as unknown as BaselineRow[];

  const flag: Record<RecentWindow, (r: BaselineRow) => boolean> = {
    [TopPlayersPeriod.Day]: (r) => r.in_24h === true,
    [TopPlayersPeriod.Week]: (r) => r.in_7d === true,
    [TopPlayersPeriod.Month]: (r) => r.in_30d === true,
  };
  for (const r of rows) {
    const snapshot = baselineSnapshot(playerId, r);
    for (const w of open) if (flag[w](r)) out[w]?.set(snapshot.tankId, snapshot);
  }
  return out;
}

/** A baseline row as `tankPeriod` consumes it: only the rating inputs are
 * real, the rest is absent because nothing diffs it. */
function baselineSnapshot(playerId: number, r: BaselineRow): TankSnapshot {
  return {
    playerId,
    tankId: Number(r.tank_id),
    takenAt: new Date(r.taken_at),
    battles: Number(r.battles),
    wins: Number(r.wins),
    damageDealt: Number(r.damage_dealt),
    spotted: Number(r.spotted),
    frags: Number(r.frags),
    droppedCapturePoints: Number(r.dropped_capture_points),
    radioAssistedDamage: Number(r.radio_assisted_damage),
    trackAssistedDamage: Number(r.track_assisted_damage),
    xp: Number(r.xp),
    markOfMastery: r.mark_of_mastery == null ? null : Number(r.mark_of_mastery),
    // Not needed for the rating diff.
    marksOnGun: null,
    markPercent: null,
    survivedBattles: null,
    hits: null,
    shots: null,
    piercings: null,
    damageBlocked: null,
    damageReceived: null,
    capturePoints: null,
    stunNumber: null,
    stunAssistedDamage: null,
    tankingFactor: null,
    maxXp: null,
    maxFrags: null,
    draws: null,
  };
}

/**
 * A player's ratings over each recent window (24h, 7d, 30d), over every battle
 * and over each tier floor's share of them, from ONE read of the snapshots.
 *
 * The floors are a filter on the same diff rather than a query of their own, so
 * they cost nothing beyond the arithmetic, and the three windows share one
 * ranking of the player's rows (see `windowBaselines`). Keeping these in
 * lockstep with every snapshot is what lets the leaderboards rank by stored
 * values instead of scanning the 588M-row tank_snapshots table every hour.
 */
export async function computeWindowRatings(
  region: Region,
  playerId: number,
  tanks: TankStats[],
  ctx: RatingContext,
  lastBattleAt: Date | null,
): Promise<Record<RecentWindow, WindowRatings>> {
  const baselines = await windowBaselines(region, playerId, lastBattleAt);
  const out = {} as Record<RecentWindow, WindowRatings>;
  RECENT_WINDOWS.forEach((window) => {
    const baseline = baselines[window];
    const recent =
      baseline === null ? [] : (tankPeriod(tanks, baseline, null)?.tanks ?? []);
    const byFloor = {} as Record<TierFloor, WindowRating>;
    for (const floor of TIER_FLOORS) {
      byFloor[floor] = rateTanks(
        recent.filter((t) => (ctx.encyclopedia[String(t.tank_id)]?.tier ?? 0) >= floor),
        ctx,
      );
    }
    out[window] = { all: rateTanks(recent, ctx), byFloor };
  });
  return out;
}

/**
 * The all-tier window figures as the player row stores them, read by the
 * profile's rating columns and the clan pages. One place for the mapping so the
 * snapshot path and the backfill cannot write them differently.
 */
export function playerWindowColumns(windows: Record<RecentWindow, WindowRatings>) {
  const d1 = windows[TopPlayersPeriod.Day].all;
  const d7 = windows[TopPlayersPeriod.Week].all;
  const d30 = windows[TopPlayersPeriod.Month].all;
  return {
    wn730d: d30.wn7,
    wn830d: d30.wn8,
    wnx30d: d30.wnx,
    battles30d: d30.battles,
    wins30d: d30.wins,
    wn724h: d1.wn7,
    wn824h: d1.wn8,
    wnx24h: d1.wnx,
    battles24h: d1.battles,
    wins24h: d1.wins,
    wn77d: d7.wn7,
    wn87d: d7.wn8,
    wnx7d: d7.wnx,
    battles7d: d7.battles,
    wins7d: d7.wins,
  };
}

/**
 * Store the per-floor window ratings the recent boards rank by.
 *
 * Only what clears the window's battle floor is kept, since nothing else reads
 * this table, and what no longer clears it is removed in the same pass, so the
 * table holds exactly the rankable rows as of the account's last snapshot.
 */
export async function writeTierWindowRatings(
  region: Region,
  accountId: number,
  windows: Record<RecentWindow, WindowRatings>,
): Promise<void> {
  const table = playerTierWindowRatingsByRegion[region];
  const rows = RECENT_WINDOWS.flatMap((period) =>
    TIER_FLOORS.flatMap((minTier) => {
      const r = windows[period].byFloor[minTier];
      if (r.battles == null || r.battles < TOP_PLAYERS_MIN_BATTLES[period]) return [];
      return [
        {
          accountId,
          period,
          minTier,
          battles: r.battles,
          wins: r.wins ?? 0,
          wn7: r.wn7,
          wn8: r.wn8,
          wnx: r.wnx,
          updatedAt: new Date(),
        },
      ];
    }),
  );
  const keys = rows.map((r) => `${r.period}:${r.minTier}`);
  await db
    .delete(table)
    .where(
      and(
        eq(table.accountId, accountId),
        keys.length > 0
          ? notInArray(sql`${table.period} || ':' || ${table.minTier}`, keys)
          : undefined,
      ),
    );
  if (rows.length === 0) return;
  await db
    .insert(table)
    .values(rows)
    .onConflictDoUpdate({
      target: [table.accountId, table.period, table.minTier],
      set: {
        battles: sql`excluded.battles`,
        wins: sql`excluded.wins`,
        wn7: sql`excluded.wn7`,
        wn8: sql`excluded.wn8`,
        wnx: sql`excluded.wnx`,
        updatedAt: sql`excluded.updated_at`,
      },
    });
}
