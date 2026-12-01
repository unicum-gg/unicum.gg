import { and, asc, eq, inArray } from "drizzle-orm";
import {
  clansByRegion,
  playersByRegion,
  RegionCapability,
  regionHas,
  tankLoadoutsByRegion,
  topMarksByTankByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { resolvePlayerBadges } from "@unicum.gg/core/players/badges";
import type { Region } from "@unicum.gg/wargaming";

export type TankMarkHolder = {
  rank: number;
  marks: number;
  account_id: number;
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  battles: number;
  avg_damage: number;
  avg_assist: number;
  winrate: number;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  /** Battles on the vehicle at the first snapshot carrying the mark: what it
   * took at most. */
  marked_by: number;
  /** Whether we saw the vehicle without the mark first. When false,
   * `marked_by` is when we started tracking it rather than when it landed. */
  mark_observed: boolean;
  /** Progress towards the next mark, 0 to 100, as the player's own garage last
   * reported it through the mod. Null for everyone not running it. */
  mark_percent: number | null;
  is_verified: boolean;
  is_supporter: boolean;
  twitch_login: string | null;
  tournament_wins: number;
  tournament_featured_wins: number;
  tournament_best_title: string | null;
};

export type TankMarkHolders = {
  holders: TankMarkHolder[];
  computedAt: Date | null;
};

/**
 * The fastest holders of each mark level on one vehicle, from the nightly ranking
 * (see `*_top_marks_by_tank`), with the crests and the mod's progress attached.
 *
 * The progress is read live rather than stored with the ranking: it is the one
 * figure here that moves between two nights, and the garage reports it as a
 * state of today rather than as a measurement tied to a battle.
 */
export async function getTankMarkHolders(
  region: Region,
  tankId: number,
): Promise<TankMarkHolders> {
  // No players served means no nightly walk, so no relation to read.
  if (!regionHas(region, RegionCapability.Players)) {
    return { holders: [], computedAt: null };
  }
  const table = topMarksByTankByRegion[region];
  const players = playersByRegion[region];
  const clans = clansByRegion[region];
  // The clan from our own rows rather than stored with the ranking (see the
  // table): it is a few hundred lookups by key, and fresher than the night.
  const rows = await db
    .select({
      row: table,
      clanTag: clans.tag,
      clanColor: clans.color,
    })
    .from(table)
    .leftJoin(players, eq(players.accountId, table.accountId))
    .leftJoin(clans, eq(clans.id, players.clanId))
    .where(eq(table.tankId, tankId))
    .orderBy(asc(table.marks), asc(table.rank));
  if (rows.length === 0) return { holders: [], computedAt: null };

  const ids = rows.map((r) => r.row.accountId);
  const loadouts = tankLoadoutsByRegion[region];
  const [badges, progress] = await Promise.all([
    resolvePlayerBadges(region, ids),
    db
      .select({
        accountId: loadouts.accountId,
        markPercent: loadouts.markPercent,
      })
      .from(loadouts)
      .where(
        and(eq(loadouts.tankId, tankId), inArray(loadouts.accountId, ids)),
      ),
  ]);
  const percentOf = new Map(
    progress.map((p) => [Number(p.accountId), p.markPercent]),
  );

  return {
    holders: rows
      // Highest level first, best first within it.
      .sort((a, b) => b.row.marks - a.row.marks || a.row.rank - b.row.rank)
      .map(({ row: r, clanTag, clanColor }) => {
        const b = badges.get(r.accountId);
        return {
          rank: r.rank,
          marks: r.marks,
          account_id: r.accountId,
          nickname: r.nickname,
          // A blanked clan answers an empty tag (see `*_clans`): no clan.
          clan_tag: clanTag || null,
          clan_color: clanTag ? clanColor : null,
          battles: r.battles,
          avg_damage: r.avgDamage,
          avg_assist: r.avgAssist,
          winrate: r.winrate,
          wn7: r.wn7,
          wn8: r.wn8,
          wnx: r.wnx,
          marked_by: r.markedBy,
          mark_observed: r.markObserved,
          mark_percent: percentOf.get(r.accountId) ?? null,
          is_verified: b?.verified ?? false,
          is_supporter: b?.supporter ?? false,
          twitch_login: b?.twitchLogin ?? null,
          tournament_wins: b?.tournamentWins ?? 0,
          tournament_featured_wins: b?.tournamentFeaturedWins ?? 0,
          tournament_best_title: b?.tournamentBestTitle ?? null,
        };
      }),
    computedAt: rows[0]?.row.computedAt ?? null,
  };
}
