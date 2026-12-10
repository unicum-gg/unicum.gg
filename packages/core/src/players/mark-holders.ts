import { and, eq, isNotNull, sql } from "drizzle-orm";
import {
  tankLoadoutsByRegion,
  tankMarkHoldersByRegion,
  tankSnapshotsByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";
import { markLandingSql } from "./mark-landing";
import type { MarkReading } from "./marks";

/** The levels a holder row exists for. */
const MARK_LEVELS = [1, 2, 3] as const;

type Holder = { accountId: number; playerId: number };

/**
 * Record every mark level this player now holds on these vehicles and that
 * `*_tank_mark_holders` does not know yet, and drop the levels a reading
 * proves they never held.
 *
 * The battles a level took is the smaller of two upper bounds: the first of
 * the player's own snapshots carrying it (`markLandingSql`, which ignores the
 * readings from before the portal parser was fixed and those a later drop
 * disproves), and the battles the reading itself was taken at. The second is
 * what makes a fresh reading honest: our snapshots of a vehicle trail the
 * portal, so the newest one can predate the battles the mark was read at, and
 * dating the mark by it published a player as nine battles faster than he was
 * (see `MarkReading`). Whether a reading below the level came first is read
 * from the snapshots.
 *
 * A mark never comes off a gun, so a reading of fewer marks than a stored row,
 * taken at or after the battles that row claims the mark by, proves the row
 * false: that is a value the portal once handed over in the wrong column.
 *
 * Rows already there are skipped before anything is read, so a garage the
 * table already knows costs one primary-key probe per (vehicle, level). Fails
 * open like the mark counts beside it: the list is derived and must never roll
 * back the write that fed it.
 */
export async function recordMarkHolders(
  region: Region,
  holder: Holder,
  readings: Map<number, MarkReading>,
): Promise<void> {
  const holders = tankMarkHoldersByRegion[region];
  const disproving = [...readings]
    .filter(([, r]) => r.battles != null && r.marks < MARK_LEVELS.length)
    .map(
      ([tankId, r]) =>
        sql`(${tankId}::int, ${r.marks}::int, ${r.battles}::int)`,
    );
  if (disproving.length > 0) {
    try {
      await db.execute(sql`
        DELETE FROM ${holders} h
        USING (VALUES ${sql.join(disproving, sql`, `)})
          AS r(tank_id, marks, battles)
        WHERE h.account_id = ${holder.accountId}
          AND h.tank_id = r.tank_id
          AND h.marks > r.marks
          AND h.marked_by <= r.battles
      `);
    } catch (err) {
      console.error(
        `[mark-holders] ${region}/${holder.accountId} disproved rows failed:`,
        err,
      );
    }
  }

  const levels = [...readings].flatMap(([tankId, r]) =>
    MARK_LEVELS.filter((lvl) => lvl <= r.marks).map(
      (lvl) => sql`(${tankId}::int, ${lvl}::int, ${r.battles}::int)`,
    ),
  );
  if (levels.length === 0) return;
  try {
    await db.execute(sql`
      INSERT INTO ${holders}
        (tank_id, account_id, marks, marked_by, mark_observed)
      SELECT v.tank_id, ${holder.accountId}, v.lvl,
             LEAST(f.first_at, v.read_at),
             COALESCE(f.first_below < LEAST(f.first_at, v.read_at), false)
      FROM (
        SELECT t.tank_id, t.lvl, t.read_at
        FROM (VALUES ${sql.join(levels, sql`, `)}) AS t(tank_id, lvl, read_at)
        WHERE NOT EXISTS (
          SELECT 1 FROM ${holders} h
          WHERE h.tank_id = t.tank_id
            AND h.account_id = ${holder.accountId}
            AND h.marks = t.lvl
        )
      ) v
      CROSS JOIN LATERAL ${markLandingSql(
        region,
        holder.playerId,
        sql`v.tank_id`,
        sql`v.lvl`,
      )} f
      -- LEAST ignores a null, so either bound alone is enough.
      WHERE COALESCE(f.first_at, v.read_at) IS NOT NULL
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
 * Bring the snapshots and `*_tank_mark_holders` up to date with a reading of
 * the player's garage, from the portal or the mod, which is what each
 * vehicle's Marks tab ranks.
 *
 * A portal read covers the whole garage while a snapshot only rewrites the
 * vehicles that were played, so the newest row of every other vehicle the read
 * describes is patched first: otherwise a vehicle whose marks were never read
 * (every vehicle a player received since their last read, measured at 57,912
 * of 62,543 accounts on the FV4602 Victorious four days after its release)
 * would keep its null until it is played again with somebody watching.
 */
export async function storeMarkHolders(
  region: Region,
  holder: Holder,
  portalMarks: Map<number, MarkReading> | null,
  fromGarage: Map<number, MarkReading>,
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
  // The mod outranks the portal on a vehicle both describe, as everywhere.
  const readings = new Map([...(portalMarks ?? []), ...fromGarage]);
  await recordMarkHolders(region, holder, readings);
}

/**
 * Write the marks a reading found onto the vehicle's newest snapshot, where it
 * is the very state the reading describes and the two differ.
 *
 * The newest row's value was usually carried forward by the bulk pipeline
 * (`carryForwardMarks`) rather than read, so replacing it with a reading is a
 * correction, not a rewrite of history, but only when the row has the battles
 * the reading was taken at. One with fewer predates the reading, and marking
 * it would date the mark to before it was earned: that is how a three-mark gun
 * read at 93 battles was stored at 84. The lookup rides the table's primary key
 * `(player_id, tank_id, battles)`.
 *
 * Vehicles the mod reported from the garage are skipped: `applyGarageMarks`
 * ranks that reading above the portal's on every snapshot write, and this must
 * not undo it between two of them.
 */
export async function patchLatestSnapshotMarks(
  region: Region,
  holder: Holder,
  readings: Map<number, MarkReading>,
): Promise<number> {
  const loadouts = tankLoadoutsByRegion[region];
  const fromGarage = await db
    .select({ tankId: loadouts.tankId })
    .from(loadouts)
    .where(
      and(eq(loadouts.accountId, holder.accountId), isNotNull(loadouts.marks)),
    );
  const skip = new Set(fromGarage.map((r) => Number(r.tankId)));
  const values = [...readings]
    .filter(([tankId, r]) => !skip.has(tankId) && r.battles != null)
    .map(
      ([tankId, r]) =>
        sql`(${tankId}::int, ${r.marks}::int, ${r.battles}::int)`,
    );
  if (values.length === 0) return 0;

  const snapshots = tankSnapshotsByRegion[region];
  const updated = (await db.execute(sql`
    UPDATE ${snapshots} AS s
    SET marks_on_gun = v.marks
    FROM (VALUES ${sql.join(values, sql`, `)}) AS v(tank_id, marks, battles)
    WHERE s.player_id = ${holder.playerId}
      AND s.tank_id = v.tank_id
      AND s.battles = v.battles
      AND s.marks_on_gun IS DISTINCT FROM v.marks
    RETURNING s.tank_id
  `)) as unknown as unknown[];
  return updated.length;
}
