import {
  buildPlayerTankCounts,
  type PlayedTank,
  type PlayerTankCounts,
  TANKS_BOARD_MIN_BATTLES,
} from "@unicum.gg/shared";
import { pgClient } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";
import { tankTierLookup, writePlayerTankCountsBatch } from "./tank-counts";

/**
 * Seed `*_player_tanks` from the tanks already sitting in the snapshots.
 *
 * The snapshot path writes the count for every account it reads from now on,
 * but an account that has stopped playing is never read again, and a board
 * built only on the accounts read since the deploy would publish whoever
 * happened to play this week. Every tank an account has played already has a
 * row in `*_tank_snapshots`, so the count is recoverable without a Wargaming
 * call.
 *
 * Deliberate rather than a cron, resumable by `--from` like
 * `backfill-player-marks`, and folded by `buildPlayerTankCounts`, the function
 * the live writer uses, so the two cannot count differently.
 *
 * The cost is the disk, not the query: measured on EU, 88s per thousand
 * accounts, about 600 snapshot rows each read off a primary key whose
 * visibility map is mostly unset, so 1.9 million accounts over the board's
 * floor is two days. `minBattles` is what makes that affordable in order: a
 * tank count of 500 took at least 21,000 battles on the first 3,000 accounts
 * read, so a pass at 30,000 (420,000 accounts on EU, about ten hours) puts the
 * top of the board in place, and the full pass can follow at leisure.
 */

/** Accounts per pass. */
const CHUNK = 1000;

export type TankBackfillProgress = {
  /** The highest `players.id` this chunk covered, what `--from` resumes at. */
  cursor: number;
  examined: number;
  written: number;
};

export type TankBackfillOptions = {
  from?: number;
  /** Only accounts with at least this many battles, never below the board's
   * own floor. */
  minBattles?: number;
  limit?: number;
  onProgress?: (p: TankBackfillProgress) => void;
};

export async function backfillPlayerTanks(
  region: Region,
  { from = 0, minBattles, limit, onProgress }: TankBackfillOptions = {},
): Promise<TankBackfillProgress> {
  const tierOf = await tankTierLookup(region);
  const players = `${region}_players`;
  const snapshots = `${region}_tank_snapshots`;
  const total: TankBackfillProgress = { cursor: from, examined: 0, written: 0 };
  const floor = Math.max(TANKS_BOARD_MIN_BATTLES, minBattles ?? 0);

  // One reserved connection with the planner hints `backfill-player-marks`
  // uses, for its reason: the chunk's `player_id` set is served exactly by the
  // (player_id, tank_id, battles) primary key, and any other plan over a
  // 411-million-row table spills to disk.
  const conn = await pgClient.reserve();
  try {
    await conn`SET enable_seqscan = off`;
    await conn`SET enable_bitmapscan = off`;
    await conn`SET jit = off`;

    for (;;) {
      if (limit != null && total.examined >= limit) break;
      const take = limit != null ? Math.min(CHUNK, limit - total.examined) : CHUNK;
      const ids = (await conn`
        SELECT id, account_id, battles
        FROM ${conn(players)}
        WHERE id > ${total.cursor}
          AND battles >= ${floor}
          AND soft_deleted_at IS NULL
        ORDER BY id
        LIMIT ${take}
      `) as unknown as Array<{ id: number; account_id: number; battles: number }>;
      if (ids.length === 0) break;

      const playerIds = ids.map((r) => r.id);
      // The newest row of each (player, tank) run carries its battles, which
      // is all the fold needs: a tank counts once it holds one.
      const rows = (await conn`
        SELECT DISTINCT ON (s.player_id, s.tank_id)
          s.player_id, s.tank_id, s.battles, s.taken_at
        FROM ${conn(snapshots)} s
        WHERE s.player_id = ANY(${playerIds})
        ORDER BY s.player_id, s.tank_id, s.battles DESC
      `) as unknown as Array<{
        player_id: number;
        tank_id: number;
        battles: number;
        taken_at: Date;
      }>;

      const perPlayer = new Map<number, { tanks: PlayedTank[]; at: Date }>();
      for (const row of rows) {
        const id = Number(row.player_id);
        let entry = perPlayer.get(id);
        if (!entry) {
          entry = { tanks: [], at: new Date(0) };
          perPlayer.set(id, entry);
        }
        entry.tanks.push({ tankId: Number(row.tank_id), battles: Number(row.battles) });
        // The newest snapshot behind the count, which is when the account's
        // tanks were last read.
        const at = new Date(row.taken_at);
        if (at > entry.at) entry.at = at;
      }

      const batch: Array<{
        accountId: number;
        counts: PlayerTankCounts;
        battles: number;
        measuredAt: Date;
      }> = [];
      for (const player of ids) {
        const entry = perPlayer.get(Number(player.id));
        if (!entry) continue;
        const counts = buildPlayerTankCounts(entry.tanks, tierOf);
        if (counts.total === 0) continue;
        batch.push({
          accountId: Number(player.account_id),
          counts,
          battles: Number(player.battles),
          measuredAt: entry.at,
        });
      }
      total.written += await writePlayerTankCountsBatch(region, batch);
      total.examined += ids.length;
      total.cursor = playerIds[playerIds.length - 1];
      onProgress?.({ ...total });

      if (ids.length < take) break;
    }
  } finally {
    // postgres.js issues no DISCARD on release, so the hints are undone by
    // hand or every later query on this pooled connection inherits them.
    try {
      await conn`RESET enable_seqscan`;
      await conn`RESET enable_bitmapscan`;
      await conn`RESET jit`;
    } catch {
      // A dead connection cannot be reset and is discarded anyway.
    } finally {
      conn.release();
    }
  }
  return total;
}
