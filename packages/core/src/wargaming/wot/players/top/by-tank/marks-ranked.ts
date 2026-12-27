import { sql } from "drizzle-orm";
import {
  RatingMetric,
  playersByRegion,
  tankMarkHoldersByRegion,
  tankSnapshotsByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { traced } from "@unicum.gg/core/lib/perf-trace";
import { markedAtSql } from "@unicum.gg/core/players/mark-landing";
import { ratingContext, ratingsOf } from "@unicum.gg/core/tanks/loadout-sql";
import type { Region } from "@unicum.gg/wargaming";

/** Holders listed per vehicle, all levels together. */
export const MARK_HOLDERS_PER_TANK = 500;

/** The levels a mark is held at, read best first. */
const MARK_LEVELS = [3, 2, 1] as const;

/**
 * Rows read past what a level still has to fill, since the slice is cut BEFORE
 * the player join and so has to carry the rows that join drops: an account
 * whose player row we do not hold, and a soft-deleted one (1,580 of 2.76M on
 * EU, 0.06%). A tenth of the list is generous for both.
 */
const JOIN_SLACK = 50;

/** One listed holder: the highest level they hold and their record on it. */
export type RankedMarkHolder = {
  accountId: number;
  nickname: string;
  marks: number;
  battles: number;
  avgDamage: number;
  avgAssist: number;
  winrate: number;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  markedBy: number;
  markObserved: boolean;
  /** When the mark was first in our data, at the latest: see `markedAtSql`. */
  markedAt: Date | null;
};

/** How many players we know to hold at least each level on a vehicle. */
export type MarkHolderCounts = { mark1: number; mark2: number; mark3: number };

export type RankedMarkHolders = {
  holders: RankedMarkHolder[];
  /** Every holder we know of on the vehicle, listed or not. A row exists for
   * each level a player reached, so these are "at least" counts. */
  counts: MarkHolderCounts;
};

/** A holder the list will carry, before their record on the vehicle is read. */
type Candidate = {
  accountId: number;
  playerId: number;
  nickname: string;
  marks: number;
  markedBy: number;
  markObserved: boolean;
  recordedAt: Date;
};

type CandidateRow = {
  account_id: string | number;
  player_id: string | number;
  nickname: string;
  marks: number;
  marked_by: number;
  mark_observed: boolean;
  recorded_at: Date | string;
};

type RecordRow = {
  player_id: string | number;
  marked_at: Date | string | null;
  battles: number;
  wins: number;
  damage_dealt: string | number;
  spotted: number;
  frags: number;
  dropped_capture_points: number;
  radio_assisted_damage: string | number;
  track_assisted_damage: string | number;
};

/**
 * The fastest holders of one vehicle, from `*_tank_mark_holders`, with no
 * battle floor: each player at the highest level they reached, the three-mark
 * holders by how few battles the mark took, then the two-mark and one-mark
 * holders the same way where there are not enough of them to fill the list.
 *
 * Read live, which the nightly list could not be, and read **level by level**,
 * which is what makes that affordable. Asked as one statement over the
 * vehicle's whole range it cost 30.6 seconds cold and 4.2 warm on the IS-7
 * (2026-12-27): the list wants `marks DESC, marked_by ASC`, a mixed direction
 * no index serves, so Postgres read all 404,696 holder rows of the vehicle
 * (865,011 buffers for the heap each row's payload columns needed), hash-joined
 * them against a SEQUENTIAL SCAN of all 2.76M players, and sorted 300,120
 * survivors to take 500. Every level is a constant here instead, so each slice
 * is a forward walk of `*_tank_mark_holders_rank_idx` that stops at its own
 * LIMIT, and the player rows are looked up by key: 1.5 seconds cold, 63ms warm.
 *
 * The levels are read in turn and the walk stops as soon as the list is full,
 * so a vehicle with 500 three-mark holders costs one slice.
 */
export async function readRankedMarkHolders(
  region: Region,
  tankId: number,
): Promise<RankedMarkHolders> {
  const [candidates, counted, context] = await Promise.all([
    traced("marks: candidates", () => readCandidates(region, tankId)),
    traced("marks: counts", () => readCounts(region, tankId)),
    ratingContext(region, tankId),
  ]);
  const rows = await traced("marks: records", () =>
    readRecords(region, tankId, candidates),
  );

  const out: RankedMarkHolder[] = [];
  for (const c of candidates) {
    const r = rows.get(c.playerId);
    if (!r) continue;
    const battles = Number(r.battles);
    const damage = Number(r.damage_dealt);
    const assisted =
      Number(r.radio_assisted_damage) + Number(r.track_assisted_damage);
    const ratings = ratingsOf(context, {
      battles,
      wins: Number(r.wins),
      damage,
      assisted,
      kills: Number(r.frags),
      spotted: Number(r.spotted),
      defended: Number(r.dropped_capture_points),
    });
    out.push({
      accountId: c.accountId,
      nickname: c.nickname,
      marks: c.marks,
      battles,
      avgDamage: damage / battles,
      avgAssist: assisted / battles,
      winrate: (Number(r.wins) / battles) * 100,
      wn7: finite(ratings[RatingMetric.Wn7]),
      wn8: finite(ratings[RatingMetric.Wn8]),
      wnx: finite(ratings[RatingMetric.Wnx]),
      markedBy: c.markedBy,
      markObserved: c.markObserved,
      markedAt: r.marked_at == null ? null : new Date(r.marked_at),
    });
  }
  // Fewest battles first within a level, ties on combined damage per battle,
  // which is what the marks themselves are measured on.
  out.sort(
    (a, b) =>
      b.marks - a.marks ||
      a.markedBy - b.markedBy ||
      b.avgDamage + b.avgAssist - (a.avgDamage + a.avgAssist),
  );
  return { holders: out, counts: counted };
}

/**
 * The accounts the list will carry, best level first, each with the player row
 * the record is read against. One statement per level, stopping as soon as the
 * list is full, so a vehicle with 500 three-mark holders costs one.
 *
 * A lower level leaves out the accounts already listed above it, in the
 * statement rather than afterwards: a player who reached three marks holds a
 * row at two and at one as well, with FEWER battles on each, so their lower
 * rows would otherwise sit at the head of the next slice and crowd out the
 * rows it was asked for.
 *
 * `marked_by, account_id` rather than `marked_by` alone, which is what the
 * index gives: the list is cut at 500 and a vehicle has far more than one
 * holder at a given battle count (five of the IS-7's are tied at 100), so
 * without the second key which of a tied group lands inside the list is decided
 * by where its row physically sits. The account id makes the cut reproducible.
 * It does NOT make it meaningful: the page's documented tie-break is combined
 * damage per battle, and that can only order the rows the cut already kept,
 * here as in the single statement this replaced.
 */
async function readCandidates(
  region: Region,
  tankId: number,
): Promise<Candidate[]> {
  const holders = tankMarkHoldersByRegion[region];
  const players = playersByRegion[region];
  const out: Candidate[] = [];
  const listed: number[] = [];
  for (const level of MARK_LEVELS) {
    const want = MARK_HOLDERS_PER_TANK - out.length;
    if (want <= 0) break;
    const above =
      listed.length === 0
        ? sql``
        : sql` AND account_id NOT IN (${sql.join(
            listed.map((id) => sql`${id}`),
            sql`, `,
          )})`;
    const rows = (await db.execute(sql`
      SELECT h.account_id, p.id AS player_id, p.nickname, h.marks,
             h.marked_by, h.mark_observed, h.recorded_at
      FROM (
        SELECT account_id, marks, marked_by, mark_observed, recorded_at
        FROM ${holders}
        WHERE tank_id = ${tankId} AND marks = ${level}${above}
        ORDER BY marked_by, account_id
        LIMIT ${want + JOIN_SLACK}
      ) h
      INNER JOIN ${players} p ON p.account_id = h.account_id
      WHERE p.soft_deleted_at IS NULL
      ORDER BY h.marked_by, h.account_id
    `)) as unknown as CandidateRow[];
    for (const r of rows) {
      if (out.length >= MARK_HOLDERS_PER_TANK) break;
      const accountId = Number(r.account_id);
      listed.push(accountId);
      out.push({
        accountId,
        playerId: Number(r.player_id),
        nickname: r.nickname,
        marks: Number(r.marks),
        markedBy: Number(r.marked_by),
        markObserved: r.mark_observed === true,
        recordedAt: new Date(r.recorded_at),
      });
    }
  }
  return out;
}

/**
 * Each listed holder's record on the vehicle: their newest snapshot by primary
 * key, and when the mark was in our data at the latest. Keyed by player id, so
 * a holder with no snapshot of the vehicle (or none with a battle on it) is
 * simply absent and drops off the list, as the single statement's inner join
 * used to drop them.
 */
async function readRecords(
  region: Region,
  tankId: number,
  candidates: Candidate[],
): Promise<Map<number, RecordRow>> {
  if (candidates.length === 0) return new Map();
  const snapshots = tankSnapshotsByRegion[region];
  // Cast every row rather than the first: `VALUES` takes its column types from
  // the first row, and a null in it would type the column `text`.
  const values = sql.join(
    candidates.map(
      (c) =>
        sql`(${c.playerId}::int, ${c.markedBy}::int, ${c.recordedAt.toISOString()}::timestamptz)`,
    ),
    sql`, `,
  );
  const rows = (await db.execute(sql`
    SELECT c.player_id, s.battles, s.wins, s.damage_dealt, s.spotted, s.frags,
           s.dropped_capture_points, s.radio_assisted_damage,
           s.track_assisted_damage,
           ${markedAtSql(region, sql`c.player_id`, tankId, sql`c.marked_by`, sql`c.recorded_at`)}
             AS marked_at
    FROM (VALUES ${values}) AS c(player_id, marked_by, recorded_at)
    CROSS JOIN LATERAL (
      SELECT * FROM ${snapshots}
      WHERE player_id = c.player_id AND tank_id = ${tankId}
      ORDER BY battles DESC LIMIT 1
    ) s
    WHERE s.battles > 0
  `)) as unknown as RecordRow[];
  return new Map(rows.map((r) => [Number(r.player_id), r]));
}

/**
 * How many players hold each level on the vehicle, listed or not.
 *
 * One scalar subquery per level rather than a `GROUP BY marks`. Both walk the
 * same ranges of `*_tank_mark_holders_rank_idx` and neither can stop early (a
 * count over an index range is the whole range), but the group-by reads all
 * three at once under parallel workers where each level alone is a tight
 * index-only scan: 91ms against 43ms warm on the IS-7's 404,696 holder rows
 * (2026-12-27, the one-mark range alone being 300,120 of them). Kept as one
 * statement rather than three awaited together, so a request still holds one
 * connection of the worker's twelve.
 *
 * Both readings rest on the table's visibility map, and it was empty: the table
 * had never been vacuumed, so the "index-only" scan fetched the heap for
 * 311,222 of the rows it counted and the group-by cost 10.1 SECONDS cold and
 * 777ms warm. A `VACUUM (ANALYZE)` on 2026-12-27 took that to 13 heap fetches.
 * Autovacuum maintains it from here (the insert threshold had been met many
 * times over), but a count on this table is only ever as fast as that map.
 */
async function readCounts(
  region: Region,
  tankId: number,
): Promise<MarkHolderCounts> {
  const holders = tankMarkHoldersByRegion[region];
  const at = (level: number) => sql`(
    SELECT count(*)::int FROM ${holders}
    WHERE tank_id = ${tankId} AND marks = ${level}
  )`;
  const rows = (await db.execute(sql`
    SELECT ${at(1)} AS mark1, ${at(2)} AS mark2, ${at(3)} AS mark3
  `)) as unknown as Array<MarkHolderCounts>;
  const row = rows[0];
  return {
    mark1: Number(row?.mark1 ?? 0),
    mark2: Number(row?.mark2 ?? 0),
    mark3: Number(row?.mark3 ?? 0),
  };
}

function finite(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) ? value : null;
}
