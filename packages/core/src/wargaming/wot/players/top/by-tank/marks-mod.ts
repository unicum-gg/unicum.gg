import { and, eq, isNotNull, sql } from "drizzle-orm";
import {
  playersByRegion,
  tankLoadoutsByRegion,
  tankSnapshotsByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";
import {
  markedAtSql,
  markLandingSql,
} from "@unicum.gg/core/players/mark-landing";

/** What the mod last reported for one player on one vehicle. */
export type ModMark = { marks: number | null; percent: number };

/**
 * Everyone whose garage reported a mark percentage on this vehicle through the
 * mod, by account. Read through the vehicle index: a few rows per vehicle.
 */
export async function readModMarks(
  region: Region,
  tankId: number,
): Promise<Map<number, ModMark>> {
  const loadouts = tankLoadoutsByRegion[region];
  const rows = await db
    .select({
      accountId: loadouts.accountId,
      marks: loadouts.marks,
      percent: loadouts.markPercent,
    })
    .from(loadouts)
    .where(and(eq(loadouts.tankId, tankId), isNotNull(loadouts.markPercent)));
  return new Map(
    rows.map((r) => [
      Number(r.accountId),
      { marks: r.marks, percent: Number(r.percent) },
    ]),
  );
}

/** A mod user's record on the vehicle, shaped like a stored ranking row. */
export type ModHolderRecord = {
  accountId: number;
  nickname: string;
  battles: number;
  avgDamage: number;
  avgAssist: number;
  winrate: number;
  markedBy: number;
  markObserved: boolean;
  markedAt: Date | null;
};

/**
 * The record of mod users the nightly ranking does not list, read from their
 * own snapshots by primary key: their latest row on the vehicle, and the first
 * one carrying `level` marks with whether one before it showed fewer (the same
 * two figures the walk stores, see `*_top_marks_by_tank`).
 *
 * This is what keeps the promise the tab makes to mod users: a three-mark
 * holder running it is shown with their percentage even when they were too
 * slow, or below the walk's hundred-battle floor, to make the stored list.
 * No floor here, since the mod's own report is what vouches for the mark.
 */
export async function readModHolderRecords(
  region: Region,
  tankId: number,
  accountIds: number[],
  level: number,
): Promise<ModHolderRecord[]> {
  if (accountIds.length === 0) return [];
  const players = playersByRegion[region];
  const snapshots = tankSnapshotsByRegion[region];
  const ids = sql.join(
    accountIds.map((id) => sql`${id}`),
    sql`, `,
  );
  const rows = (await db.execute(sql`
    SELECT p.account_id, p.nickname, s.battles, s.wins, s.damage_dealt,
           s.radio_assisted_damage, s.track_assisted_damage,
           f.first_at, f.first_below,
           ${markedAtSql(region, sql`p.id`, tankId, sql`f.first_at`, null)} AS marked_at
    FROM ${players} p
    CROSS JOIN LATERAL (
      SELECT battles, wins, damage_dealt, radio_assisted_damage,
             track_assisted_damage
      FROM ${snapshots}
      WHERE player_id = p.id AND tank_id = ${tankId}
      ORDER BY battles DESC LIMIT 1
    ) s
    CROSS JOIN LATERAL ${markLandingSql(region, sql`p.id`, tankId, level)} f
    WHERE p.account_id IN (${ids})
      AND s.battles > 0
  `)) as unknown as Record<string, unknown>[];
  return rows.map((r) => {
    const battles = Number(r.battles);
    // The mod saw the mark before any portal read did: the first snapshot to
    // carry it is unknown, so the bound is today's battle count.
    const firstAt = r.first_at == null ? battles : Number(r.first_at);
    return {
      accountId: Number(r.account_id),
      nickname: String(r.nickname),
      battles,
      avgDamage: Number(r.damage_dealt) / battles,
      avgAssist:
        (Number(r.radio_assisted_damage) + Number(r.track_assisted_damage)) /
        battles,
      winrate: (Number(r.wins) / battles) * 100,
      markedBy: firstAt,
      // Only true when a row showed fewer marks BEFORE the first one with
      // them (`markLandingSql` counts the ones after a drop only).
      markObserved:
        r.first_at != null &&
        r.first_below != null &&
        Number(r.first_below) < firstAt,
      // Null when the mod saw the mark before any snapshot carried it.
      markedAt: r.marked_at == null ? null : new Date(String(r.marked_at)),
    };
  });
}
