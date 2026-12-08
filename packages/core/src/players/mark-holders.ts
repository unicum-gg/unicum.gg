import { and, eq, isNotNull, sql } from "drizzle-orm";
import {
  tankLoadoutsByRegion,
  tankMarkHoldersByRegion,
  tankSnapshotsByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";

/** The levels a holder row exists for. */
const MARK_LEVELS = [1, 2, 3] as const;

/**
 * Record every mark level this player now holds on these vehicles and that
 * `*_tank_mark_holders` does not know yet, read from their own snapshots.
 *
 * Called right after marks reach the snapshots (a portal read, the mod's
 * garage), so the rows it reads include the ones just written. For each new
 * level it stores the battles at the first snapshot carrying it and whether one
 * before it showed fewer, the two figures the Marks tab ranks and qualifies on.
 * Rows already there are skipped before anything is read, so a garage the
 * table already knows costs one primary-key probe per (vehicle, level).
 *
 * Fails open like the mark counts beside it: the list is derived from the
 * snapshots and must never roll back the write that fed them.
 */
export async function recordMarkHolders(
  region: Region,
  holder: { accountId: number; playerId: number },
  tankIds: Iterable<number>,
): Promise<void> {
  const ids = [...new Set(tankIds)];
  if (ids.length === 0) return;
  const pairs = sql.join(
    ids.flatMap((tankId) =>
      MARK_LEVELS.map((lvl) => sql`(${tankId}::int, ${lvl}::int)`),
    ),
    sql`, `,
  );
  const holders = tankMarkHoldersByRegion[region];
  const snapshots = tankSnapshotsByRegion[region];
  try {
    await db.execute(sql`
      INSERT INTO ${holders}
        (tank_id, account_id, marks, marked_by, mark_observed)
      SELECT v.tank_id, ${holder.accountId}, v.lvl, f.first_at,
             COALESCE(f.seen_below, false)
      FROM (
        SELECT t.tank_id, t.lvl
        FROM (VALUES ${pairs}) AS t(tank_id, lvl)
        WHERE NOT EXISTS (
          SELECT 1 FROM ${holders} h
          WHERE h.tank_id = t.tank_id
            AND h.account_id = ${holder.accountId}
            AND h.marks = t.lvl
        )
      ) v
      CROSS JOIN LATERAL (
        SELECT min(s.battles) FILTER (WHERE s.marks_on_gun >= v.lvl) AS first_at,
               -- Marks never come off a gun, so any reading below the level
               -- came before it: we saw this one land.
               bool_or(s.marks_on_gun < v.lvl) AS seen_below
        FROM ${snapshots} s
        WHERE s.player_id = ${holder.playerId}
          AND s.tank_id = v.tank_id
          AND s.marks_on_gun IS NOT NULL
      ) f
      WHERE f.first_at IS NOT NULL
      ON CONFLICT DO NOTHING
    `);
  } catch (err) {
    console.error(
      `[mark-holders] ${region}/${holder.accountId} record failed:`,
      err,
    );
  }
}

/**
 * Bring `*_tank_mark_holders` up to date with the marks this snapshot just
 * wrote, which is what each vehicle's Marks tab ranks.
 *
 * A portal read covers the whole garage while the snapshot only rewrites the
 * vehicles that were played, so the others' newest rows are patched first:
 * otherwise a vehicle whose marks were never read (every vehicle a player
 * received since their last read, measured at 57,912 of 62,543 accounts on the
 * FV4602 Victorious four days after its release) would keep its null until
 * it is played again with somebody watching. Only the vehicles carrying a mark
 * are then recorded, from the portal or the mod; a carried-forward value is
 * one an earlier write already recorded.
 */
export async function storeMarkHolders(
  region: Region,
  holder: { accountId: number; playerId: number },
  portalMarks: Map<number, number> | null,
  fromGarage: number[],
): Promise<void> {
  if (portalMarks) {
    try {
      await patchLatestSnapshotMarks(region, holder, portalMarks);
    } catch (err) {
      console.error(
        `[mark-holders] ${region}/${holder.accountId} marks patch failed:`,
        err,
      );
    }
  }
  await recordMarkHolders(region, holder, [
    ...(portalMarks ? markedTanks(portalMarks) : []),
    ...fromGarage,
  ]);
}

/**
 * Overwrite the marks on each vehicle's newest snapshot with what the portal
 * just said, where they differ.
 *
 * The newest row's value was usually carried forward by the bulk pipeline
 * (`carryForwardMarks`) rather than read, so replacing it with a reading is a
 * correction, not a rewrite of history. Newest is the highest battle count, the
 * same tie-break `carryForwardMarks` uses, and the lookup rides the table's
 * primary key `(player_id, tank_id, battles)`.
 *
 * Vehicles the mod reported from the garage are skipped: `applyGarageMarks`
 * ranks that reading above the portal's on every snapshot write, and this must
 * not undo it between two of them.
 */
export async function patchLatestSnapshotMarks(
  region: Region,
  holder: { accountId: number; playerId: number },
  marks: Map<number, number>,
): Promise<number> {
  const loadouts = tankLoadoutsByRegion[region];
  const fromGarage = await db
    .select({ tankId: loadouts.tankId })
    .from(loadouts)
    .where(
      and(eq(loadouts.accountId, holder.accountId), isNotNull(loadouts.marks)),
    );
  const skip = new Set(fromGarage.map((r) => Number(r.tankId)));
  const values = [...marks]
    .filter(([tankId]) => !skip.has(tankId))
    .map(([tankId, level]) => sql`(${tankId}::int, ${level}::int)`);
  if (values.length === 0) return 0;

  const snapshots = tankSnapshotsByRegion[region];
  const updated = (await db.execute(sql`
    UPDATE ${snapshots} AS s
    SET marks_on_gun = v.marks
    FROM (VALUES ${sql.join(values, sql`, `)}) AS v(tank_id, marks)
    WHERE s.player_id = ${holder.playerId}
      AND s.tank_id = v.tank_id
      AND s.battles = (
        SELECT MAX(x.battles) FROM ${snapshots} x
        WHERE x.player_id = ${holder.playerId} AND x.tank_id = v.tank_id
      )
      AND s.marks_on_gun IS DISTINCT FROM v.marks
    RETURNING s.tank_id
  `)) as unknown as unknown[];
  return updated.length;
}

/** The vehicles a portal read found at least one mark on. */
export function markedTanks(marks: Map<number, number>): number[] {
  return [...marks].filter(([, level]) => level > 0).map(([tankId]) => tankId);
}
