import { topMarksByTankByRegion } from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";

/** Holders kept per vehicle, all levels together. */
export const MARK_HOLDERS_PER_TANK = 500;

/** The mark levels a ranking is kept for, highest first. */
export const MARK_LEVELS = [3, 2, 1] as const;
export type MarkLevel = (typeof MARK_LEVELS)[number];

export type MarkHolderEntry = {
  accountId: number;
  nickname: string;
  battles: number;
  avgDamage: number;
  avgAssist: number;
  winrate: number;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  /** Battles at the first snapshot carrying the mark (see the table). */
  markedBy: number;
  /** Whether an earlier snapshot showed the vehicle without it. */
  markObserved: boolean;
};

/** Combined damage per battle, what a tie on battles is broken by. */
const combined = (e: MarkHolderEntry) => e.avgDamage + e.avgAssist;

/** Whether `a` ranks above `b`: fewer battles to the mark, then more damage. */
const ranksAbove = (a: MarkHolderEntry, b: MarkHolderEntry) =>
  a.markedBy < b.markedBy ||
  (a.markedBy === b.markedBy && combined(a) > combined(b));

/**
 * When each mark level first shows up in one (player, vehicle) history, fed the
 * walk's rows in ascending battles and reset between pairs.
 *
 * A row whose marks are unknown says nothing either way and is skipped. Marks
 * never come off a gun, so the first row at a level or above is the first time
 * we saw it, and any known row below before it means we saw it being earned.
 */
export function createMarkProgress() {
  const firstAt: (number | null)[] = [null, null, null, null];
  const seenBelow = [false, false, false, false];
  return {
    reset(): void {
      firstAt.fill(null);
      seenBelow.fill(false);
    },
    see(battles: number, marks: unknown): void {
      if (marks == null) return;
      const m = Number(marks);
      for (const level of MARK_LEVELS) {
        if (firstAt[level] != null) continue;
        if (m >= level) firstAt[level] = battles;
        else seenBelow[level] = true;
      }
    },
    firstAt: (level: MarkLevel) => firstAt[level],
    observed: (level: MarkLevel) => seenBelow[level],
  };
}

/**
 * The fastest mark holders of each vehicle, collected inside the nightly
 * `top-players-by-tank` walk (see `*_top_marks_by_tank` for why it rides that
 * walk rather than reading anything of its own).
 *
 * One list of `MARK_HOLDERS_PER_TANK` per vehicle: the three-mark holders
 * first, and the lower levels only where there are not enough of those to
 * fill it, since nobody reads past them otherwise.
 *
 * Each level is kept sorted and capped as it fills, and a level's cap is
 * what the levels above it leave. Those only ever grow, so a holder trimmed
 * off a lower level could never have come back: the memory is bounded by
 * vehicles x the cap rather than by the holders, of which a popular vehicle
 * has tens of thousands.
 */
export function createMarkHoldersAccumulator() {
  const byTank = new Map<number, Record<MarkLevel, MarkHolderEntry[]>>();

  function offer(tankId: number, marks: number, entry: MarkHolderEntry): void {
    if (marks !== 1 && marks !== 2 && marks !== 3) return;
    if (!Number.isFinite(combined(entry))) return;
    let levels = byTank.get(tankId);
    if (!levels) {
      levels = { 1: [], 2: [], 3: [] };
      byTank.set(tankId, levels);
    }
    let room = MARK_HOLDERS_PER_TANK;
    for (const level of MARK_LEVELS) {
      const list = levels[level];
      if (level === marks) {
        if (room <= 0) return;
        if (list.length >= room && !ranksAbove(entry, list[list.length - 1])) {
          return;
        }
        let i = list.length;
        while (i > 0 && ranksAbove(entry, list[i - 1])) i--;
        list.splice(i, 0, entry);
      }
      // A level above this one may have just grown: trim what it now leaves.
      if (list.length > Math.max(room, 0)) list.length = Math.max(room, 0);
      room -= list.length;
    }
  }

  /**
   * Replace the region's rankings with what this walk collected.
   *
   * Its own transaction, after the leaderboard's, for the reason the tier grid
   * gives: it is a by-product of the walk, and a failure here (a table not yet
   * migrated, above all) must not cost the night's leaderboard.
   */
  async function write(region: Region): Promise<number> {
    const table = topMarksByTankByRegion[region];
    const values: (typeof table.$inferInsert)[] = [];
    for (const [tankId, levels] of byTank) {
      // One ranking per vehicle, highest level first.
      let rank = 0;
      for (const marks of MARK_LEVELS) {
        for (const e of levels[marks]) {
          rank += 1;
          values.push({
            tankId,
            marks,
            rank,
            accountId: e.accountId,
            nickname: e.nickname,
            battles: e.battles,
            avgDamage: e.avgDamage,
            avgAssist: e.avgAssist,
            winrate: e.winrate,
            wn7: finite(e.wn7),
            wn8: finite(e.wn8),
            wnx: finite(e.wnx),
            markedBy: e.markedBy,
            markObserved: e.markObserved,
          });
        }
      }
    }
    await db.transaction(async (tx) => {
      await tx.delete(table);
      for (let i = 0; i < values.length; i += 1000) {
        await tx.insert(table).values(values.slice(i, i + 1000));
      }
    });
    return values.length;
  }

  return { offer, write };
}

function finite(value: number | null): number | null {
  return value != null && Number.isFinite(value) ? value : null;
}
