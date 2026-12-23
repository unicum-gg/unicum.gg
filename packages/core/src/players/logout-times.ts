import { sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { playersByRegion, type Player } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import type { PlayerInfo } from "@unicum.gg/core/wargaming/wot/accounts";
import { logoutAtOf } from ".";

/**
 * Writes `logout_at` for the players the chunk found unchanged.
 *
 * Those are skipped because `last_battle_time` did not move, but a player who
 * logged in and out without fighting moved `logout_at` all the same, and the
 * profile's "last seen online" reads it. The `account/info` is already in hand,
 * so this costs one UPDATE per chunk and no Wargaming call, and it only names
 * the rows whose value actually moved (most idle accounts did not log in
 * either). Best-effort: a failure here costs a fresher timestamp, never the
 * chunk.
 */
export async function writeLogoutTimes(
  region: Region,
  unchanged: Player[],
  infosByAccount: Map<number, PlayerInfo>,
): Promise<void> {
  const moved: { id: number; at: Date }[] = [];
  for (const player of unchanged) {
    const info = infosByAccount.get(player.accountId);
    const at = info ? logoutAtOf(info) : null;
    if (at && at.getTime() !== player.logoutAt?.getTime()) {
      moved.push({ id: player.id, at });
    }
  }
  if (moved.length === 0) return;
  const players = playersByRegion[region];
  const values = sql.join(
    moved.map((m) => sql`(${m.id}::integer, ${m.at.toISOString()}::timestamptz)`),
    sql`, `,
  );
  await db
    .execute(
      sql`UPDATE ${players} SET logout_at = v.logout_at FROM (VALUES ${values}) AS v(id, logout_at) WHERE ${players.id} = v.id`,
    )
    .catch((err) => {
      console.error(`[snapshot-pipeline-${region}] logout_at write failed:`, err);
    });
}
