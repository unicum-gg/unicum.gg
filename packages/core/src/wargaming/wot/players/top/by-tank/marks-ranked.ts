import { sql } from "drizzle-orm";
import {
  RatingMetric,
  playersByRegion,
  tankMarkHoldersByRegion,
  tankSnapshotsByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { markedAtSql } from "@unicum.gg/core/players/mark-landing";
import { ratingContext, ratingsOf } from "@unicum.gg/core/tanks/loadout-sql";
import type { Region } from "@unicum.gg/wargaming";

/** Holders listed per vehicle, all levels together. */
export const MARK_HOLDERS_PER_TANK = 500;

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

type Row = {
  account_id: string | number;
  nickname: string;
  marks: number;
  marked_by: number;
  mark_observed: boolean;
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
 * Read live, which the nightly list could not be: the holders of one vehicle
 * sit under one index range (a few thousand rows on the most marked vehicles),
 * and each listed holder's record is their newest snapshot by primary key. The
 * ratings are computed here with the site's own formulas from that record.
 */
export async function readRankedMarkHolders(
  region: Region,
  tankId: number,
): Promise<RankedMarkHolders> {
  const holders = tankMarkHoldersByRegion[region];
  const players = playersByRegion[region];
  const snapshots = tankSnapshotsByRegion[region];
  const [rows, counted, context] = await Promise.all([
    db.execute(sql`
      WITH best AS (
        SELECT DISTINCT ON (account_id) account_id, marks, marked_by,
               mark_observed, recorded_at
        FROM ${holders}
        WHERE tank_id = ${tankId}
        ORDER BY account_id, marks DESC
      ),
      listed AS (
        SELECT b.*, p.id AS player_id, p.nickname
        FROM best b
        INNER JOIN ${players} p ON p.account_id = b.account_id
        WHERE p.soft_deleted_at IS NULL
        ORDER BY b.marks DESC, b.marked_by ASC
        LIMIT ${MARK_HOLDERS_PER_TANK}
      )
      SELECT l.account_id, l.nickname, l.marks, l.marked_by, l.mark_observed,
             s.battles, s.wins, s.damage_dealt, s.spotted, s.frags,
             s.dropped_capture_points, s.radio_assisted_damage,
             s.track_assisted_damage,
             ${markedAtSql(region, sql`l.player_id`, tankId, sql`l.marked_by`, sql`l.recorded_at`)}
               AS marked_at
      FROM listed l
      CROSS JOIN LATERAL (
        SELECT * FROM ${snapshots}
        WHERE player_id = l.player_id AND tank_id = ${tankId}
        ORDER BY battles DESC LIMIT 1
      ) s
      WHERE s.battles > 0
    `) as unknown as Promise<Row[]>,
    db.execute(sql`
      SELECT marks, count(*)::int AS n FROM ${holders}
      WHERE tank_id = ${tankId}
      GROUP BY marks
    `) as unknown as Promise<Array<{ marks: number; n: number }>>,
    ratingContext(region, tankId),
  ]);

  const out = rows.map((r): RankedMarkHolder => {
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
    return {
      accountId: Number(r.account_id),
      nickname: r.nickname,
      marks: Number(r.marks),
      battles,
      avgDamage: damage / battles,
      avgAssist: assisted / battles,
      winrate: (Number(r.wins) / battles) * 100,
      wn7: finite(ratings[RatingMetric.Wn7]),
      wn8: finite(ratings[RatingMetric.Wn8]),
      wnx: finite(ratings[RatingMetric.Wnx]),
      markedBy: Number(r.marked_by),
      markObserved: r.mark_observed === true,
      markedAt: r.marked_at == null ? null : new Date(r.marked_at),
    };
  });
  // Fewest battles first within a level, ties on combined damage per battle,
  // which is what the marks themselves are measured on.
  out.sort(
    (a, b) =>
      b.marks - a.marks ||
      a.markedBy - b.markedBy ||
      b.avgDamage + b.avgAssist - (a.avgDamage + a.avgAssist),
  );
  const at = (level: number) =>
    Number(counted.find((c) => Number(c.marks) === level)?.n ?? 0);
  return {
    holders: out,
    counts: { mark1: at(1), mark2: at(2), mark3: at(3) },
  };
}

function finite(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) ? value : null;
}
