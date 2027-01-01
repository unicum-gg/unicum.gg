import { and, between, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { type NewPlayerSnapshot, type Player, type PlayerSnapshot, playerSnapshotsByRegion, playersByRegion, tankLoadoutsByRegion, tankSnapshotsByRegion, computeAvgTier, buildWN8Fallback, computeWN7, computeWN8, computeWNX, computeMR, RatedMode, type Stats, type StrongholdStats } from "@unicum.gg/shared";
import { discoverClansBackground } from "@unicum.gg/core/discovery/clans";
import { discoverFromClanHistoryBackground } from "@unicum.gg/core/discovery/player-history";
import { playerChannel, publish } from "@unicum.gg/core/live/pubsub";
import { bustPlayerDetailCache } from "./detail-cache";
import type { Region } from "@unicum.gg/wargaming";
import type {
  PlayerInfo,
  PlayerSearchResult,
} from "@unicum.gg/core/wargaming/wot/accounts";
import { getVehicleEncyclopedia } from "@unicum.gg/core/wargaming/wot/tanks/encyclopedia";
import {
  getWN8ExpectedValues,
  getWNXExpectedValues,
} from "@unicum.gg/core/wargaming/wot/wn-expected";
import type { TankStats, TankStatsWithModes } from "@unicum.gg/core/wargaming/wot/tanks";
import { hasReadMarks, writePlayerMarkCounts } from "./mark-counts";
import { fetchPlayerMarkReadings, type MarkReading, marksOf } from "./marks";
import { readsUnreadMarks } from "./mark-readings";
import { refreshPlayerMarks } from "./mark-refresh";
import { storeMarkHolders } from "./mark-holders";
import { bulkInsertTankSnapshots } from "./tanks";
import { writePlayerTankCounts } from "./tank-counts";
import { bulkUpsertTankModes } from "./tank-modes";
import { upsertPlayerArchivedModes } from "./archived-modes";
import { computeDueAt } from "./refresh-policy";
import {
  computeWindowRatings,
  playerWindowColumns,
  writeTierWindowRatings,
} from "./window-ratings";

const SNAPSHOT_THROTTLE_MS = 60 * 60 * 1000; // 1 hour

export type { Stats, StrongholdStats };

export type SnapshotContext = {
  player: Player;
  latest: PlayerSnapshot;
};

export async function findPlayerByNicknameInDB(
  region: Region,
  nickname: string,
): Promise<PlayerSearchResult | null> {
  const players = playersByRegion[region];
  const [row] = await db
    .select({ accountId: players.accountId, nickname: players.nickname })
    .from(players)
    .where(sql`LOWER(${players.nickname}) = LOWER(${nickname})`)
    .limit(1);
  if (!row) return null;
  return { account_id: row.accountId, nickname: row.nickname };
}

export function statsFromSnapshot(s: PlayerSnapshot): Stats {
  return {
    battles: s.battles,
    wins: s.wins,
    losses: s.losses,
    draws: s.draws,
    survivedBattles: s.survivedBattles,
    frags: s.frags,
    damageDealt: s.damageDealt,
    xp: s.xp,
    spotted: s.spotted,
    capturePoints: s.capturePoints,
    droppedCapturePoints: s.droppedCapturePoints,
    hits: s.hits,
    shots: s.shots,
    globalRating: s.globalRating,
    wtr: s.wtr,
  };
}

export function skirmishStatsFromSnapshot(s: PlayerSnapshot): StrongholdStats | null {
  if (s.skirmishBattles === null) return null;
  return {
    battles: s.skirmishBattles,
    wins: s.skirmishWins ?? 0,
    losses: s.skirmishLosses ?? 0,
    draws: s.skirmishDraws ?? 0,
    survivedBattles: s.skirmishSurvivedBattles ?? 0,
    frags: s.skirmishFrags ?? 0,
    damageDealt: s.skirmishDamageDealt ?? 0,
    spotted: s.skirmishSpotted ?? 0,
    capturePoints: s.skirmishCapturePoints ?? 0,
    droppedCapturePoints: s.skirmishDroppedCapturePoints ?? 0,
    battleAvgXp: s.skirmishBattleAvgXp ?? 0,
  };
}

export function fortifiedStatsFromSnapshot(s: PlayerSnapshot): StrongholdStats | null {
  if (s.fortifiedBattles === null) return null;
  return {
    battles: s.fortifiedBattles,
    wins: s.fortifiedWins ?? 0,
    losses: s.fortifiedLosses ?? 0,
    draws: s.fortifiedDraws ?? 0,
    survivedBattles: s.fortifiedSurvivedBattles ?? 0,
    frags: s.fortifiedFrags ?? 0,
    damageDealt: s.fortifiedDamageDealt ?? 0,
    spotted: s.fortifiedSpotted ?? 0,
    capturePoints: s.fortifiedCapturePoints ?? 0,
    droppedCapturePoints: s.fortifiedDroppedCapturePoints ?? 0,
    battleAvgXp: s.fortifiedBattleAvgXp ?? 0,
  };
}

/**
 * What a mode gained between two snapshots.
 *
 * Every counter subtracts, except the experience, which Wargaming hands over as
 * an average: subtracting two career averages gives a few points either way
 * (it read "-3.00" over 177 Skirmishes), not the average of the battles in
 * between. That average is the gained total over the gained battles, so it
 * needs the totals: exact when both snapshots stored the mode's `xp`, rebuilt
 * from `battle_avg_xp * battles` otherwise. The rebuild is off by the rounding
 * of the two averages spread over the window's battles, so it is close on a
 * busy window and never absurd; it is floored at zero for the windows thin
 * enough for that rounding to push it under.
 */
export function diffStrongholdStats(
  curr: StrongholdStats,
  prev: StrongholdStats,
  xp: { curr: number | null | undefined; prev: number | null | undefined } = {
    curr: null,
    prev: null,
  },
): StrongholdStats {
  const battles = curr.battles - prev.battles;
  const gainedXp =
    xp.curr != null && xp.prev != null
      ? xp.curr - xp.prev
      : curr.battleAvgXp * curr.battles - prev.battleAvgXp * prev.battles;
  return {
    battles,
    wins: curr.wins - prev.wins,
    losses: curr.losses - prev.losses,
    draws: curr.draws - prev.draws,
    survivedBattles: curr.survivedBattles - prev.survivedBattles,
    frags: curr.frags - prev.frags,
    damageDealt: curr.damageDealt - prev.damageDealt,
    spotted: curr.spotted - prev.spotted,
    capturePoints: curr.capturePoints - prev.capturePoints,
    droppedCapturePoints: curr.droppedCapturePoints - prev.droppedCapturePoints,
    battleAvgXp: battles > 0 ? Math.max(0, gainedXp / battles) : 0,
  };
}

export function epicStatsFromSnapshot(s: PlayerSnapshot): StrongholdStats | null {
  if (s.epicBattles === null) return null;
  return {
    battles: s.epicBattles,
    wins: s.epicWins ?? 0,
    losses: s.epicLosses ?? 0,
    draws: s.epicDraws ?? 0,
    survivedBattles: s.epicSurvivedBattles ?? 0,
    frags: s.epicFrags ?? 0,
    damageDealt: s.epicDamageDealt ?? 0,
    spotted: s.epicSpotted ?? 0,
    capturePoints: s.epicCapturePoints ?? 0,
    droppedCapturePoints: s.epicDroppedCapturePoints ?? 0,
    battleAvgXp: s.epicBattleAvgXp ?? 0,
  };
}

/**
 * The 2015 Rampage event's record, which Wargaming carries as
 * `statistics.fallout`. Named for the column prefix rather than the mode, like
 * every sibling here. See `RatedMode.Rampage` for why this is not Steel Hunter.
 */
export function falloutStatsFromSnapshot(s: PlayerSnapshot): StrongholdStats | null {
  if (s.falloutBattles === null) return null;
  return {
    battles: s.falloutBattles,
    wins: s.falloutWins ?? 0,
    losses: s.falloutLosses ?? 0,
    draws: s.falloutDraws ?? 0,
    survivedBattles: s.falloutSurvivedBattles ?? 0,
    frags: s.falloutFrags ?? 0,
    damageDealt: s.falloutDamageDealt ?? 0,
    spotted: s.falloutSpotted ?? 0,
    capturePoints: s.falloutCapturePoints ?? 0,
    droppedCapturePoints: s.falloutDroppedCapturePoints ?? 0,
    battleAvgXp: s.falloutBattleAvgXp ?? 0,
  };
}

export function rankedStatsFromSnapshot(s: PlayerSnapshot): StrongholdStats | null {
  if (s.rankedBattles === null) return null;
  return {
    battles: s.rankedBattles,
    wins: s.rankedWins ?? 0,
    losses: s.rankedLosses ?? 0,
    draws: s.rankedDraws ?? 0,
    survivedBattles: s.rankedSurvivedBattles ?? 0,
    frags: s.rankedFrags ?? 0,
    damageDealt: s.rankedDamageDealt ?? 0,
    spotted: s.rankedSpotted ?? 0,
    capturePoints: s.rankedCapturePoints ?? 0,
    droppedCapturePoints: s.rankedDroppedCapturePoints ?? 0,
    battleAvgXp: s.rankedBattleAvgXp ?? 0,
  };
}

export function cwAbsoluteStatsFromSnapshot(s: PlayerSnapshot): StrongholdStats | null {
  if (s.cwAbsoluteBattles === null) return null;
  return {
    battles: s.cwAbsoluteBattles,
    wins: s.cwAbsoluteWins ?? 0,
    losses: s.cwAbsoluteLosses ?? 0,
    draws: s.cwAbsoluteDraws ?? 0,
    survivedBattles: s.cwAbsoluteSurvivedBattles ?? 0,
    frags: s.cwAbsoluteFrags ?? 0,
    damageDealt: s.cwAbsoluteDamageDealt ?? 0,
    spotted: s.cwAbsoluteSpotted ?? 0,
    capturePoints: s.cwAbsoluteCapturePoints ?? 0,
    droppedCapturePoints: s.cwAbsoluteDroppedCapturePoints ?? 0,
    battleAvgXp: s.cwAbsoluteBattleAvgXp ?? 0,
  };
}

export function cwChampionStatsFromSnapshot(s: PlayerSnapshot): StrongholdStats | null {
  if (s.cwChampionBattles === null) return null;
  return {
    battles: s.cwChampionBattles,
    wins: s.cwChampionWins ?? 0,
    losses: s.cwChampionLosses ?? 0,
    draws: s.cwChampionDraws ?? 0,
    survivedBattles: s.cwChampionSurvivedBattles ?? 0,
    frags: s.cwChampionFrags ?? 0,
    damageDealt: s.cwChampionDamageDealt ?? 0,
    spotted: s.cwChampionSpotted ?? 0,
    capturePoints: s.cwChampionCapturePoints ?? 0,
    droppedCapturePoints: s.cwChampionDroppedCapturePoints ?? 0,
    battleAvgXp: s.cwChampionBattleAvgXp ?? 0,
  };
}

export function cwMiddleStatsFromSnapshot(s: PlayerSnapshot): StrongholdStats | null {
  if (s.cwMiddleBattles === null) return null;
  return {
    battles: s.cwMiddleBattles,
    wins: s.cwMiddleWins ?? 0,
    losses: s.cwMiddleLosses ?? 0,
    draws: s.cwMiddleDraws ?? 0,
    survivedBattles: s.cwMiddleSurvivedBattles ?? 0,
    frags: s.cwMiddleFrags ?? 0,
    damageDealt: s.cwMiddleDamageDealt ?? 0,
    spotted: s.cwMiddleSpotted ?? 0,
    capturePoints: s.cwMiddleCapturePoints ?? 0,
    droppedCapturePoints: s.cwMiddleDroppedCapturePoints ?? 0,
    battleAvgXp: s.cwMiddleBattleAvgXp ?? 0,
  };
}

export function diffStats(curr: Stats, prev: Stats): Stats {
  return {
    battles: curr.battles - prev.battles,
    wins: curr.wins - prev.wins,
    losses: curr.losses - prev.losses,
    draws: curr.draws - prev.draws,
    survivedBattles: curr.survivedBattles - prev.survivedBattles,
    frags: curr.frags - prev.frags,
    damageDealt: curr.damageDealt - prev.damageDealt,
    xp: curr.xp - prev.xp,
    spotted: curr.spotted - prev.spotted,
    capturePoints: curr.capturePoints - prev.capturePoints,
    droppedCapturePoints: curr.droppedCapturePoints - prev.droppedCapturePoints,
    hits: curr.hits - prev.hits,
    shots: curr.shots - prev.shots,
    globalRating: curr.globalRating - prev.globalRating,
    wtr:
      curr.wtr !== null && prev.wtr !== null ? curr.wtr - prev.wtr : null,
  };
}

function snapshotFromInfo(
  playerId: number,
  info: PlayerInfo,
  wtr: number | null,
): NewPlayerSnapshot {
  const s = info.statistics.all;
  const sk = info.statistics.stronghold_skirmish;
  const fo = info.statistics.stronghold_defense;
  const ep = info.statistics.epic;
  const fa = info.statistics.fallout;
  const rk = info.statistics.ranked_battles;
  const cwa = info.statistics.globalmap_absolute;
  const cwc = info.statistics.globalmap_champion;
  const cwm = info.statistics.globalmap_middle;
  return {
    playerId,
    lastBattleAt: new Date(info.last_battle_time * 1000),
    battles: s.battles,
    wins: s.wins,
    losses: s.losses,
    draws: s.draws,
    survivedBattles: s.survived_battles,
    frags: s.frags,
    damageDealt: s.damage_dealt,
    damageReceived: s.damage_received,
    xp: s.xp,
    battleAvgXp: s.battle_avg_xp,
    spotted: s.spotted,
    capturePoints: s.capture_points,
    droppedCapturePoints: s.dropped_capture_points,
    hits: s.hits,
    shots: s.shots,
    hitsPercents: s.hits_percents,
    globalRating: info.global_rating,
    wtr,
    clanId: info.clan_id,
    skirmishBattles: sk?.battles ?? null,
    skirmishWins: sk?.wins ?? null,
    skirmishLosses: sk?.losses ?? null,
    skirmishDraws: sk?.draws ?? null,
    skirmishSurvivedBattles: sk?.survived_battles ?? null,
    skirmishFrags: sk?.frags ?? null,
    skirmishDamageDealt: sk?.damage_dealt ?? null,
    skirmishSpotted: sk?.spotted ?? null,
    skirmishCapturePoints: sk?.capture_points ?? null,
    skirmishDroppedCapturePoints: sk?.dropped_capture_points ?? null,
    skirmishBattleAvgXp: sk?.battle_avg_xp ?? null,
    skirmishXp: sk?.xp ?? null,
    fortifiedBattles: fo?.battles ?? null,
    fortifiedWins: fo?.wins ?? null,
    fortifiedLosses: fo?.losses ?? null,
    fortifiedDraws: fo?.draws ?? null,
    fortifiedSurvivedBattles: fo?.survived_battles ?? null,
    fortifiedFrags: fo?.frags ?? null,
    fortifiedDamageDealt: fo?.damage_dealt ?? null,
    fortifiedSpotted: fo?.spotted ?? null,
    fortifiedCapturePoints: fo?.capture_points ?? null,
    fortifiedDroppedCapturePoints: fo?.dropped_capture_points ?? null,
    fortifiedBattleAvgXp: fo?.battle_avg_xp ?? null,
    fortifiedXp: fo?.xp ?? null,
    epicBattles: ep?.battles ?? null,
    epicWins: ep?.wins ?? null,
    epicLosses: ep?.losses ?? null,
    epicDraws: ep?.draws ?? null,
    epicSurvivedBattles: ep?.survived_battles ?? null,
    epicFrags: ep?.frags ?? null,
    epicDamageDealt: ep?.damage_dealt ?? null,
    epicSpotted: ep?.spotted ?? null,
    epicCapturePoints: ep?.capture_points ?? null,
    epicDroppedCapturePoints: ep?.dropped_capture_points ?? null,
    epicBattleAvgXp: ep?.battle_avg_xp ?? null,
    epicXp: ep?.xp ?? null,
    falloutBattles: fa?.battles ?? null,
    falloutWins: fa?.wins ?? null,
    falloutLosses: fa?.losses ?? null,
    falloutDraws: fa?.draws ?? null,
    falloutSurvivedBattles: fa?.survived_battles ?? null,
    falloutFrags: fa?.frags ?? null,
    falloutDamageDealt: fa?.damage_dealt ?? null,
    falloutSpotted: fa?.spotted ?? null,
    falloutCapturePoints: fa?.capture_points ?? null,
    falloutDroppedCapturePoints: fa?.dropped_capture_points ?? null,
    falloutBattleAvgXp: fa?.battle_avg_xp ?? null,
    falloutXp: fa?.xp ?? null,
    rankedBattles: rk?.battles ?? null,
    rankedWins: rk?.wins ?? null,
    rankedLosses: rk?.losses ?? null,
    rankedDraws: rk?.draws ?? null,
    rankedSurvivedBattles: rk?.survived_battles ?? null,
    rankedFrags: rk?.frags ?? null,
    rankedDamageDealt: rk?.damage_dealt ?? null,
    rankedSpotted: rk?.spotted ?? null,
    rankedCapturePoints: rk?.capture_points ?? null,
    rankedDroppedCapturePoints: rk?.dropped_capture_points ?? null,
    rankedBattleAvgXp: rk?.battle_avg_xp ?? null,
    rankedXp: rk?.xp ?? null,
    cwAbsoluteBattles: cwa?.battles ?? null,
    cwAbsoluteWins: cwa?.wins ?? null,
    cwAbsoluteLosses: cwa?.losses ?? null,
    cwAbsoluteDraws: cwa?.draws ?? null,
    cwAbsoluteSurvivedBattles: cwa?.survived_battles ?? null,
    cwAbsoluteFrags: cwa?.frags ?? null,
    cwAbsoluteDamageDealt: cwa?.damage_dealt ?? null,
    cwAbsoluteSpotted: cwa?.spotted ?? null,
    cwAbsoluteCapturePoints: cwa?.capture_points ?? null,
    cwAbsoluteDroppedCapturePoints: cwa?.dropped_capture_points ?? null,
    cwAbsoluteBattleAvgXp: cwa?.battle_avg_xp ?? null,
    cwAbsoluteXp: cwa?.xp ?? null,
    cwChampionBattles: cwc?.battles ?? null,
    cwChampionWins: cwc?.wins ?? null,
    cwChampionLosses: cwc?.losses ?? null,
    cwChampionDraws: cwc?.draws ?? null,
    cwChampionSurvivedBattles: cwc?.survived_battles ?? null,
    cwChampionFrags: cwc?.frags ?? null,
    cwChampionDamageDealt: cwc?.damage_dealt ?? null,
    cwChampionSpotted: cwc?.spotted ?? null,
    cwChampionCapturePoints: cwc?.capture_points ?? null,
    cwChampionDroppedCapturePoints: cwc?.dropped_capture_points ?? null,
    cwChampionBattleAvgXp: cwc?.battle_avg_xp ?? null,
    cwChampionXp: cwc?.xp ?? null,
    cwMiddleBattles: cwm?.battles ?? null,
    cwMiddleWins: cwm?.wins ?? null,
    cwMiddleLosses: cwm?.losses ?? null,
    cwMiddleDraws: cwm?.draws ?? null,
    cwMiddleSurvivedBattles: cwm?.survived_battles ?? null,
    cwMiddleFrags: cwm?.frags ?? null,
    cwMiddleDamageDealt: cwm?.damage_dealt ?? null,
    cwMiddleSpotted: cwm?.spotted ?? null,
    cwMiddleCapturePoints: cwm?.capture_points ?? null,
    cwMiddleDroppedCapturePoints: cwm?.dropped_capture_points ?? null,
    cwMiddleBattleAvgXp: cwm?.battle_avg_xp ?? null,
    cwMiddleXp: cwm?.xp ?? null,
  };
}

/**
 * When the player last left the game, from `account/info`'s `logout_at`.
 *
 * Null for an account that reports none (0 or absent), so a write can keep the
 * value already held rather than store 1970.
 */
export function logoutAtOf(info: Pick<PlayerInfo, "logout_at">): Date | null {
  return info.logout_at > 0 ? new Date(info.logout_at * 1000) : null;
}

export async function markPlayerSeen(
  region: Region,
  info: PlayerInfo,
): Promise<Player> {
  const players = playersByRegion[region];
  const createdAt = new Date(info.created_at * 1000);
  const lastBattleAt = new Date(info.last_battle_time * 1000);
  const logoutAt = logoutAtOf(info);
  const [player] = await db
    .insert(players)
    .values({
      accountId: info.account_id,
      nickname: info.nickname,
      createdAt,
      lastBattleAt,
      logoutAt,
      clanId: info.clan_id,
      dueAt: computeDueAt(region, lastBattleAt),
    })
    .onConflictDoUpdate({
      target: players.accountId,
      set: {
        nickname: info.nickname,
        createdAt,
        lastBattleAt,
        logoutAt: logoutAt ?? sql`${players.logoutAt}`,
        clanId: info.clan_id,
        lastSeenAt: new Date(),
        // Fresh last_battle_at ⇒ recompute the next-due time in lockstep.
        dueAt: computeDueAt(region, lastBattleAt),
      },
    })
    .returning();
  if (info.clan_id !== null) {
    discoverClansBackground(region, [info.clan_id]);
  }
  return player;
}

/**
 * The tanks board's count, off the list this snapshot already holds.
 *
 * Failing open for the reason the mark counts do: the count is derived
 * convenience and must never fail a snapshot that arrived intact.
 */
async function recordTankCounts(
  region: Region,
  info: PlayerInfo,
  tanks: TankStatsWithModes[],
): Promise<void> {
  try {
    await writePlayerTankCounts(
      region,
      info.account_id,
      tanks.map((t) => ({ tankId: t.tank_id, battles: t.all.battles })),
      info.statistics.all.battles,
    );
  } catch (err) {
    console.error(`[players] ${region}/${info.account_id} tank counts failed:`, err);
  }
}

export async function recordCurrentSnapshot(
  region: Region,
  info: PlayerInfo,
  wtr: number | null = null,
  // The wide shape, because this is where the per-mode blocks are written from.
  // Everything downstream of here that only reads `all` keeps the narrow one.
  tanks: TankStatsWithModes[] = [],
  // Fetch fresh Marks of Excellence from the clan portal. The portal is capped
  // at ~1 RPS/region, so the bulk backfill passes `false` (it would otherwise
  // serialise snapshot writes to one player per second and wreck on-time
  // freshness); the on-demand/page-view paths keep it `true`.
  fetchMarks: boolean = true,
): Promise<SnapshotContext> {
  const players = playersByRegion[region];
  const playerSnapshots = playerSnapshotsByRegion[region];
  const createdAt = new Date(info.created_at * 1000);
  const lastBattleAt = new Date(info.last_battle_time * 1000);
  const logoutAt = logoutAtOf(info);
  const [player] = await db
    .insert(players)
    .values({
      accountId: info.account_id,
      nickname: info.nickname,
      createdAt,
      lastBattleAt,
      logoutAt,
      clanId: info.clan_id,
      dueAt: computeDueAt(region, lastBattleAt),
      pr: info.global_rating,
      wtr,
    })
    .onConflictDoUpdate({
      target: players.accountId,
      set: {
        nickname: info.nickname,
        createdAt,
        lastBattleAt,
        logoutAt: logoutAt ?? sql`${players.logoutAt}`,
        clanId: info.clan_id,
        lastSeenAt: new Date(),
        // Fresh last_battle_at ⇒ recompute the next-due time in lockstep.
        dueAt: computeDueAt(region, lastBattleAt),
        // Wargaming's two account ratings, written here rather than with the
        // WN ones in `updatePlayerRatings` because they need no tanks: every
        // path that reads `account/info` lands here, including the ones that
        // skip `tanks/stats`. A failed WTR call (null) keeps the last one read
        // instead of blanking a rating that has not stopped existing.
        pr: info.global_rating,
        wtr: wtr ?? sql`${players.wtr}`,
      },
    })
    .returning();

  if (info.clan_id !== null) {
    discoverClansBackground(region, [info.clan_id]);
  }

  const [latest] = await db
    .select()
    .from(playerSnapshots)
    .where(eq(playerSnapshots.playerId, player.id))
    .orderBy(desc(playerSnapshots.takenAt), desc(playerSnapshots.id))
    .limit(1);

  if (!latest) {
    discoverFromClanHistoryBackground(region, info.account_id);
  }

  const stale =
    !latest ||
    Date.now() - latest.takenAt.getTime() > SNAPSHOT_THROTTLE_MS ||
    latest.battles !== info.statistics.all.battles;

  if (!stale) {
    if (tanks.length > 0) {
      await bulkInsertTankSnapshots(region, player.id, tanks);
      await bulkUpsertTankModes(region, player.id, tanks);
      await updatePlayerRatings(region, player.id, info, tanks);
      await recordTankCounts(region, info, tanks);
      // No new battles means no mark can have moved, EXCEPT that we may never
      // have read them: the pipeline records the battles without the portal,
      // so a page view right after it lands here. See `readsUnreadMarks`.
      if (
        readsUnreadMarks({
          fetchMarks,
          everRead: await hasReadMarks(region, info.account_id),
        })
      ) {
        await refreshPlayerMarks(region, {
          accountId: info.account_id,
          playerId: player.id,
          nickname: info.nickname,
          battles: info.statistics.all.battles,
        });
      }
    }
    await upsertPlayerArchivedModes(region, player.id, info);
    return { player, latest: await backfillWtr(region, latest, wtr) };
  }

  const snap = snapshotFromInfo(player.id, info, wtr);
  const [inserted] = await db
    .insert(playerSnapshots)
    .values(snap)
    .onConflictDoUpdate({
      target: [playerSnapshots.playerId, playerSnapshots.battles],
      set: {
        skirmishBattles: snap.skirmishBattles,
        skirmishWins: snap.skirmishWins,
        skirmishLosses: snap.skirmishLosses,
        skirmishDraws: snap.skirmishDraws,
        skirmishSurvivedBattles: snap.skirmishSurvivedBattles,
        skirmishFrags: snap.skirmishFrags,
        skirmishDamageDealt: snap.skirmishDamageDealt,
        skirmishSpotted: snap.skirmishSpotted,
        skirmishCapturePoints: snap.skirmishCapturePoints,
        skirmishDroppedCapturePoints: snap.skirmishDroppedCapturePoints,
        skirmishBattleAvgXp: snap.skirmishBattleAvgXp,
        skirmishXp: snap.skirmishXp,
        fortifiedBattles: snap.fortifiedBattles,
        fortifiedWins: snap.fortifiedWins,
        fortifiedLosses: snap.fortifiedLosses,
        fortifiedDraws: snap.fortifiedDraws,
        fortifiedSurvivedBattles: snap.fortifiedSurvivedBattles,
        fortifiedFrags: snap.fortifiedFrags,
        fortifiedDamageDealt: snap.fortifiedDamageDealt,
        fortifiedSpotted: snap.fortifiedSpotted,
        fortifiedCapturePoints: snap.fortifiedCapturePoints,
        fortifiedDroppedCapturePoints: snap.fortifiedDroppedCapturePoints,
        fortifiedBattleAvgXp: snap.fortifiedBattleAvgXp,
        fortifiedXp: snap.fortifiedXp,
        epicBattles: snap.epicBattles,
        epicWins: snap.epicWins,
        epicLosses: snap.epicLosses,
        epicDraws: snap.epicDraws,
        epicSurvivedBattles: snap.epicSurvivedBattles,
        epicFrags: snap.epicFrags,
        epicDamageDealt: snap.epicDamageDealt,
        epicSpotted: snap.epicSpotted,
        epicCapturePoints: snap.epicCapturePoints,
        epicDroppedCapturePoints: snap.epicDroppedCapturePoints,
        epicBattleAvgXp: snap.epicBattleAvgXp,
        epicXp: snap.epicXp,
        falloutBattles: snap.falloutBattles,
        falloutWins: snap.falloutWins,
        falloutLosses: snap.falloutLosses,
        falloutDraws: snap.falloutDraws,
        falloutSurvivedBattles: snap.falloutSurvivedBattles,
        falloutFrags: snap.falloutFrags,
        falloutDamageDealt: snap.falloutDamageDealt,
        falloutSpotted: snap.falloutSpotted,
        falloutCapturePoints: snap.falloutCapturePoints,
        falloutDroppedCapturePoints: snap.falloutDroppedCapturePoints,
        falloutBattleAvgXp: snap.falloutBattleAvgXp,
        falloutXp: snap.falloutXp,
        rankedBattles: snap.rankedBattles,
        rankedWins: snap.rankedWins,
        rankedLosses: snap.rankedLosses,
        rankedDraws: snap.rankedDraws,
        rankedSurvivedBattles: snap.rankedSurvivedBattles,
        rankedFrags: snap.rankedFrags,
        rankedDamageDealt: snap.rankedDamageDealt,
        rankedSpotted: snap.rankedSpotted,
        rankedCapturePoints: snap.rankedCapturePoints,
        rankedDroppedCapturePoints: snap.rankedDroppedCapturePoints,
        rankedBattleAvgXp: snap.rankedBattleAvgXp,
        rankedXp: snap.rankedXp,
        cwAbsoluteBattles: snap.cwAbsoluteBattles,
        cwAbsoluteWins: snap.cwAbsoluteWins,
        cwAbsoluteLosses: snap.cwAbsoluteLosses,
        cwAbsoluteDraws: snap.cwAbsoluteDraws,
        cwAbsoluteSurvivedBattles: snap.cwAbsoluteSurvivedBattles,
        cwAbsoluteFrags: snap.cwAbsoluteFrags,
        cwAbsoluteDamageDealt: snap.cwAbsoluteDamageDealt,
        cwAbsoluteSpotted: snap.cwAbsoluteSpotted,
        cwAbsoluteCapturePoints: snap.cwAbsoluteCapturePoints,
        cwAbsoluteDroppedCapturePoints: snap.cwAbsoluteDroppedCapturePoints,
        cwAbsoluteBattleAvgXp: snap.cwAbsoluteBattleAvgXp,
        cwAbsoluteXp: snap.cwAbsoluteXp,
        cwChampionBattles: snap.cwChampionBattles,
        cwChampionWins: snap.cwChampionWins,
        cwChampionLosses: snap.cwChampionLosses,
        cwChampionDraws: snap.cwChampionDraws,
        cwChampionSurvivedBattles: snap.cwChampionSurvivedBattles,
        cwChampionFrags: snap.cwChampionFrags,
        cwChampionDamageDealt: snap.cwChampionDamageDealt,
        cwChampionSpotted: snap.cwChampionSpotted,
        cwChampionCapturePoints: snap.cwChampionCapturePoints,
        cwChampionDroppedCapturePoints: snap.cwChampionDroppedCapturePoints,
        cwChampionBattleAvgXp: snap.cwChampionBattleAvgXp,
        cwChampionXp: snap.cwChampionXp,
        cwMiddleBattles: snap.cwMiddleBattles,
        cwMiddleWins: snap.cwMiddleWins,
        cwMiddleLosses: snap.cwMiddleLosses,
        cwMiddleDraws: snap.cwMiddleDraws,
        cwMiddleSurvivedBattles: snap.cwMiddleSurvivedBattles,
        cwMiddleFrags: snap.cwMiddleFrags,
        cwMiddleDamageDealt: snap.cwMiddleDamageDealt,
        cwMiddleSpotted: snap.cwMiddleSpotted,
        cwMiddleCapturePoints: snap.cwMiddleCapturePoints,
        cwMiddleDroppedCapturePoints: snap.cwMiddleDroppedCapturePoints,
        cwMiddleBattleAvgXp: snap.cwMiddleBattleAvgXp,
        cwMiddleXp: snap.cwMiddleXp,
      },
    })
    .returning();

  if (tanks.length > 0) {
    let portalMarks: Map<number, MarkReading> | null = null;
    if (fetchMarks) {
      // A fresh snapshot means the player has played, so Marks of Excellence may
      // have moved — enrich from the portal (the public API doesn't expose them)
      // before writing. Only here (not the no-new-battles fast path) since marks
      // can't change without battles. Fail-open: no marks this cycle on a blip.
      const readings = await fetchPlayerMarkReadings(region, info.account_id);
      if (readings) {
        portalMarks = readings;
        for (const t of tanks) {
          const r = readings.get(t.tank_id);
          // Only onto the snapshot the portal actually read. The two sources
          // can disagree by a battle or two, and a mark written onto a row with
          // fewer battles than the reading claims it was earned sooner than it
          // was (see `MarkReading`): the row stays unread rather than wrong.
          if (r != null && (r.battles == null || r.battles === t.all.battles)) {
            t.marks_on_gun = r.marks;
          }
        }
        // The portal answers with the player's whole garage and no battle floor
        // on it, which is the only floor-free reading of their marks we ever
        // get, so this is where the three-marks board's counts are written from
        // (see `*_player_marks` for why the nightly snapshot walk cannot be the
        // source). Failing open for the reason `mirrorTournament` writes its
        // clan attribution outside its own transaction: the counts are derived
        // convenience and must never roll back a snapshot that arrived intact.
        try {
          await writePlayerMarkCounts(
            region,
            info.account_id,
            marksOf(readings),
            info.statistics.all.battles,
          );
        } catch (err) {
          console.error(
            `[players] ${region}/${info.account_id} mark counts failed:`,
            err,
          );
        }
      }
    } else {
      // Bulk path: skip the 1 RPS portal call and carry the last known marks
      // forward so a new-battles snapshot doesn't reset the Marks column to
      // null. A later page-view refresh will usually NOT re-read them, since
      // it finds these battles already recorded and takes the fast path; the
      // board's accounts are re-read by `marks-refresh-cron` instead.
      await carryForwardMarks(region, player.id, tanks);
    }
    // And the mod's own figures over either of those, on BOTH paths. The
    // portal gives a count and gives it slowly, a page at a time and only when
    // somebody visits; the garage sweep gives the whole fleet at once, with
    // the percent the portal has never carried. Applied last so it wins.
    const fromGarage = await applyGarageMarks(region, info.account_id, tanks);
    await bulkInsertTankSnapshots(region, player.id, tanks);
    await bulkUpsertTankModes(region, player.id, tanks);
    await updatePlayerRatings(region, player.id, info, tanks);
    await recordTankCounts(region, info, tanks);
    await storeMarkHolders(
      region,
      { accountId: info.account_id, playerId: player.id },
      portalMarks,
      fromGarage,
    );
  }
  // Off the same `account/info` this snapshot was built from, so it costs no
  // call: the five blocks come back whether or not anything asked for them.
  await upsertPlayerArchivedModes(region, player.id, info);
  publish(playerChannel(region, info.account_id), { kind: "snapshot" });
  // Fresh data just landed: drop the cached detail payload so the next request
  // rebuilds from it instead of serving the (now stale) cache until its TTL.
  // Same trigger as the LiveSync publish above, so cache + SSE stay in lockstep.
  bustPlayerDetailCache(region, info.nickname);

  if (inserted) return { player, latest: inserted };

  const [winner] = await db
    .select()
    .from(playerSnapshots)
    .where(eq(playerSnapshots.playerId, player.id))
    .orderBy(desc(playerSnapshots.takenAt), desc(playerSnapshots.id))
    .limit(1);
  return { player, latest: await backfillWtr(region, winner, wtr) };
}

/**
 * Copy each tank's last known Marks of Excellence onto the incoming stats, so a
 * marks-less bulk snapshot (backfill) never resets the Marks column to null on
 * a new-battles row. Reads the newest non-null value per tank; genuinely fresh
 * marks come from the portal on the on-demand (page-view) path.
 */
async function carryForwardMarks(
  region: Region,
  playerId: number,
  tanks: TankStats[],
): Promise<void> {
  const tankSnapshots = tankSnapshotsByRegion[region];
  const rows = await db
    .selectDistinctOn([tankSnapshots.tankId], {
      tankId: tankSnapshots.tankId,
      marksOnGun: tankSnapshots.marksOnGun,
    })
    .from(tankSnapshots)
    .where(
      and(
        eq(tankSnapshots.playerId, playerId),
        isNotNull(tankSnapshots.marksOnGun),
        // Never carry a value that isn't a real mark count forward: rows written
        // before the portal column fix (commit ca2804e) hold battle counts, and
        // copying them onto every new row is what kept them alive for weeks.
        between(tankSnapshots.marksOnGun, 0, 3),
      ),
    )
    .orderBy(
      tankSnapshots.tankId,
      desc(tankSnapshots.takenAt),
      // Tie-break rows sharing a `taken_at` (a bulk insert stamps one `now()`
      // across the whole chunk): battles only ever grows on a given tank, so the
      // highest count is the latest state.
      desc(tankSnapshots.battles),
    );
  if (rows.length === 0) return;
  const byTank = new Map(rows.map((r) => [r.tankId, r.marksOnGun]));
  for (const t of tanks) {
    const m = byTank.get(t.tank_id);
    if (m != null) t.marks_on_gun = m;
  }
}

/**
 * The marks the mod reported from the garage, which beat anything scraped.
 *
 * Two reasons it takes precedence rather than filling gaps. It is fresher: a
 * garage sweep covers the fleet in one pass on the player's own client, while
 * the portal is read one profile at a time against a cap near one request a
 * second, so a scraped count can be weeks behind a gun that has since earned
 * its third mark. And it is the only source for the PERCENT at all -- the
 * portal has never carried it, and until now the site estimated it from average
 * damage against the mark thresholds.
 *
 * Keyed on the account and not the player row: `tank_loadouts` is written by
 * the upload, which knows the game account and nothing about our own ids.
 *
 * Silent when the account has never run the mod, which is almost every account:
 * no rows, nothing applied, and the scraped counts stand as they did.
 *
 * **Applied on the way OUT as well as on the way in**, which is the whole point
 * and was learned the hard way. A snapshot is written when a tank is PLAYED, so
 * attaching the percent to one meant a tank parked since September kept the row
 * it had in September and showed nothing. Measured on a real garage: 209 tanks
 * with a percent, 88 of them visible. The percent is a state the garage reports
 * today, not a measurement taken at the time of a battle, so the page reads it
 * from the fleet and the snapshot column is left to carry the history.
 */
export async function applyGarageMarks(
  region: Region,
  accountId: number,
  tanks: TankStats[],
): Promise<Map<number, MarkReading>> {
  const loadouts = tankLoadoutsByRegion[region];
  const rows = await db
    .select({
      tankId: loadouts.tankId,
      marks: loadouts.marks,
      markPercent: loadouts.markPercent,
    })
    .from(loadouts)
    .where(eq(loadouts.accountId, accountId));
  const marked = new Map<number, MarkReading>();
  if (rows.length === 0) return marked;
  const byTank = new Map(rows.map((r) => [r.tankId, r]));
  for (const tank of tanks) {
    const found = byTank.get(tank.tank_id);
    if (!found) continue;
    // Each value on its own: a client old enough to send a loadout without
    // marks must not blank a count the portal did manage to read.
    if (found.marks != null) {
      tank.marks_on_gun = found.marks;
      marked.set(tank.tank_id, {
        marks: found.marks,
        battles: tank.all.battles,
      });
    }
    if (found.markPercent != null) tank.mark_percent = found.markPercent;
  }
  return marked;
}

/**
 * Refresh the cached wn7/wn8/wnx/wnx30d on the players row from the just
 * inserted tank snapshot set. Called inside `recordCurrentSnapshot` so every
 * fresh snapshot keeps the ratings in lockstep with the underlying data —
 * the clan members table and the player page both read these cached values
 * instead of computing at request time.
 */
async function updatePlayerRatings(
  region: Region,
  playerId: number,
  info: PlayerInfo,
  tanks: TankStats[],
): Promise<void> {
  const players = playersByRegion[region];
  const [encyclopedia, wn8Expected, wnxExpected] = await Promise.all([
    getVehicleEncyclopedia(region),
    getWN8ExpectedValues(),
    getWNXExpectedValues(),
  ]);

  const overall = info.statistics.all;
  const avgTier = computeAvgTier(tanks, encyclopedia);
  const wn7 =
    overall.battles > 0
      ? computeWN7(
          {
            battles: overall.battles,
            wins: overall.wins,
            frags: overall.frags,
            damageDealt: overall.damage_dealt,
            spotted: overall.spotted,
            droppedCapturePoints: overall.dropped_capture_points,
          },
          avgTier,
        )
      : null;
  const wn8Fallback = buildWN8Fallback(wn8Expected, encyclopedia);
  const wn8 = computeWN8(tanks, wn8Expected, encyclopedia, wn8Fallback);
  const wnx = computeWNX(tanks, wnxExpected);

  // Rampage leaderboard cache: the MR rating + the raw totals, from WG's
  // `statistics.fallout` block. Kept on the row so the board ranks by a cached
  // column; null when the account has no Rampage battles.
  //
  // The `sh_*` column names and `hr` read Steel Hunter, which this block is
  // not: it is the 2015 Rampage event, and Wargaming publishes no Steel Hunter
  // statistics anywhere (its eight dedicated vehicles carry zero rows in every
  // mode block we store). The names are physical columns on a two-million-row
  // table in three regions, so correcting them needs a deploy of its own.
  const fa = info.statistics.fallout;
  const shBattles = fa?.battles ?? null;
  const shAvgXp = fa?.battle_avg_xp ?? null;
  // Gate the rating on a known avg XP too: MR is XP-driven, so without it the
  // score would be understated. Keeping the two in lockstep also lets the
  // leaderboard treat `hr NOT NULL` as "sh_avg_xp present".
  const hr =
    shBattles && shBattles > 0 && shAvgXp != null
      ? computeMR(RatedMode.Rampage, {
          battles: shBattles,
          wins: fa?.wins ?? 0,
          avgXp: shAvgXp,
        })
      : null;

  // Recent-window ratings for each leaderboard period (24h / 7d / 30d), over
  // every battle (the columns below, read by the profile and the clan pages)
  // and over each tier floor's share of them (the recent leaderboards).
  const windows = await computeWindowRatings(
    region,
    playerId,
    tanks,
    { encyclopedia, wn8Expected, wnxExpected, wn8Fallback },
    new Date(info.last_battle_time * 1000),
  );

  await db
    .update(players)
    .set({
      wn7,
      wn8,
      wnx,
      ...playerWindowColumns(windows),
      battles: overall.battles,
      winrate: overall.battles > 0 ? overall.wins / overall.battles : null,
      hr,
      shBattles,
      shWins: fa?.wins ?? null,
      shSurvived: fa?.survived_battles ?? null,
      shDamage: fa?.damage_dealt ?? null,
      shFrags: fa?.frags ?? null,
      shAvgXp,
      // Stamped on the first snapshot only: COALESCE keeps the original value
      // for every later one, so this is immutable history rather than a
      // last-write. NOW() rather than the snapshot's own taken_at because this
      // update runs in the same breath as the insert, and the difference is
      // milliseconds against a column read by the day.
      firstSnapshotAt: sql`COALESCE(${players.firstSnapshotAt}, NOW())`,
    })
    .where(eq(players.id, playerId));
  await writeTierWindowRatings(region, info.account_id, windows);
}

async function backfillWtr(
  region: Region,
  snapshot: PlayerSnapshot,
  wtr: number | null,
): Promise<PlayerSnapshot> {
  if (snapshot.wtr !== null || wtr === null) return snapshot;
  const playerSnapshots = playerSnapshotsByRegion[region];
  await db
    .update(playerSnapshots)
    .set({ wtr })
    .where(eq(playerSnapshots.id, snapshot.id));
  return { ...snapshot, wtr };
}

export async function getPlayerIdsByAccounts(
  region: Region,
  accountIds: number[],
): Promise<Map<number, number>> {
  if (accountIds.length === 0) return new Map();
  const players = playersByRegion[region];
  const rows = await db
    .select({ id: players.id, accountId: players.accountId })
    .from(players)
    .where(inArray(players.accountId, accountIds));
  const map = new Map<number, number>();
  for (const r of rows) map.set(r.accountId, r.id);
  return map;
}

export async function getPlayersByAccounts(
  region: Region,
  accountIds: number[],
): Promise<Map<number, Player>> {
  if (accountIds.length === 0) return new Map();
  const players = playersByRegion[region];
  const rows = await db
    .select()
    .from(players)
    .where(inArray(players.accountId, accountIds));
  const map = new Map<number, Player>();
  for (const r of rows) map.set(r.accountId, r);
  return map;
}

export async function getLatestPlayerSnapshotsByAccounts(
  region: Region,
  accountIds: number[],
): Promise<Map<number, PlayerSnapshot>> {
  if (accountIds.length === 0) return new Map();
  const playerSnapshots = playerSnapshotsByRegion[region];
  const idMap = await getPlayerIdsByAccounts(region, accountIds);
  const playerIds = Array.from(idMap.values());
  if (playerIds.length === 0) return new Map();

  const rows = (await db.execute(sql`
    SELECT DISTINCT ON (player_id) *
    FROM ${playerSnapshots}
    WHERE player_id IN ${sql.raw(`(${playerIds.join(",")})`)}
    ORDER BY player_id, taken_at DESC, id DESC
  `)) as unknown as Array<{
    id: number;
    player_id: number;
    taken_at: Date;
    last_battle_at: Date | null;
    battles: number;
    wins: number;
    losses: number;
    draws: number;
    survived_battles: number;
    frags: number;
    damage_dealt: number;
    damage_received: number;
    xp: number;
    battle_avg_xp: number;
    spotted: number;
    capture_points: number;
    dropped_capture_points: number;
    hits: number;
    shots: number;
    hits_percents: number;
    global_rating: number;
    wtr: number | null;
    clan_id: number | null;
    skirmish_battles: number | null;
    skirmish_wins: number | null;
    skirmish_losses: number | null;
    skirmish_draws: number | null;
    skirmish_survived_battles: number | null;
    skirmish_frags: number | null;
    skirmish_damage_dealt: number | null;
    skirmish_spotted: number | null;
    skirmish_capture_points: number | null;
    skirmish_dropped_capture_points: number | null;
    skirmish_battle_avg_xp: number | null;
    skirmish_xp?: number | string | null;
    fortified_battles: number | null;
    fortified_wins: number | null;
    fortified_losses: number | null;
    fortified_draws: number | null;
    fortified_survived_battles: number | null;
    fortified_frags: number | null;
    fortified_damage_dealt: number | null;
    fortified_spotted: number | null;
    fortified_capture_points: number | null;
    fortified_dropped_capture_points: number | null;
    fortified_battle_avg_xp: number | null;
    fortified_xp?: number | string | null;
    epic_battles: number | null;
    epic_wins: number | null;
    epic_losses: number | null;
    epic_draws: number | null;
    epic_survived_battles: number | null;
    epic_frags: number | null;
    epic_damage_dealt: number | null;
    epic_spotted: number | null;
    epic_capture_points: number | null;
    epic_dropped_capture_points: number | null;
    epic_battle_avg_xp: number | null;
    epic_xp?: number | string | null;
    fallout_battles: number | null;
    fallout_wins: number | null;
    fallout_losses: number | null;
    fallout_draws: number | null;
    fallout_survived_battles: number | null;
    fallout_frags: number | null;
    fallout_damage_dealt: number | null;
    fallout_spotted: number | null;
    fallout_capture_points: number | null;
    fallout_dropped_capture_points: number | null;
    fallout_battle_avg_xp: number | null;
    fallout_xp?: number | string | null;
    ranked_battles: number | null;
    ranked_wins: number | null;
    ranked_losses: number | null;
    ranked_draws: number | null;
    ranked_survived_battles: number | null;
    ranked_frags: number | null;
    ranked_damage_dealt: number | null;
    ranked_spotted: number | null;
    ranked_capture_points: number | null;
    ranked_dropped_capture_points: number | null;
    ranked_battle_avg_xp: number | null;
    ranked_xp?: number | string | null;
    cw_absolute_battles: number | null;
    cw_absolute_wins: number | null;
    cw_absolute_losses: number | null;
    cw_absolute_draws: number | null;
    cw_absolute_survived_battles: number | null;
    cw_absolute_frags: number | null;
    cw_absolute_damage_dealt: number | null;
    cw_absolute_spotted: number | null;
    cw_absolute_capture_points: number | null;
    cw_absolute_dropped_capture_points: number | null;
    cw_absolute_battle_avg_xp: number | null;
    cw_absolute_xp?: number | string | null;
    cw_champion_battles: number | null;
    cw_champion_wins: number | null;
    cw_champion_losses: number | null;
    cw_champion_draws: number | null;
    cw_champion_survived_battles: number | null;
    cw_champion_frags: number | null;
    cw_champion_damage_dealt: number | null;
    cw_champion_spotted: number | null;
    cw_champion_capture_points: number | null;
    cw_champion_dropped_capture_points: number | null;
    cw_champion_battle_avg_xp: number | null;
    cw_champion_xp?: number | string | null;
    cw_middle_battles: number | null;
    cw_middle_wins: number | null;
    cw_middle_losses: number | null;
    cw_middle_draws: number | null;
    cw_middle_survived_battles: number | null;
    cw_middle_frags: number | null;
    cw_middle_damage_dealt: number | null;
    cw_middle_spotted: number | null;
    cw_middle_capture_points: number | null;
    cw_middle_dropped_capture_points: number | null;
    cw_middle_battle_avg_xp: number | null;
    cw_middle_xp?: number | string | null;
  }>;

  const playerIdToAccount = new Map<number, number>();
  for (const [accountId, playerId] of idMap) {
    playerIdToAccount.set(playerId, accountId);
  }

  const out = new Map<number, PlayerSnapshot>();
  for (const row of rows) {
    const accountId = playerIdToAccount.get(row.player_id);
    if (accountId === undefined) continue;
    out.set(accountId, {
      id: Number(row.id),
      playerId: Number(row.player_id),
      takenAt: row.taken_at instanceof Date ? row.taken_at : new Date(row.taken_at),
      lastBattleAt: row.last_battle_at ? new Date(row.last_battle_at) : null,
      battles: Number(row.battles),
      wins: Number(row.wins),
      losses: Number(row.losses),
      draws: Number(row.draws),
      survivedBattles: Number(row.survived_battles),
      frags: Number(row.frags),
      damageDealt: Number(row.damage_dealt),
      damageReceived: Number(row.damage_received),
      xp: Number(row.xp),
      battleAvgXp: Number(row.battle_avg_xp),
      spotted: Number(row.spotted),
      capturePoints: Number(row.capture_points),
      droppedCapturePoints: Number(row.dropped_capture_points),
      hits: Number(row.hits),
      shots: Number(row.shots),
      hitsPercents: Number(row.hits_percents),
      globalRating: Number(row.global_rating),
      wtr: row.wtr === null ? null : Number(row.wtr),
      clanId: row.clan_id === null ? null : Number(row.clan_id),
      skirmishBattles: row.skirmish_battles == null ? null : Number(row.skirmish_battles),
      skirmishWins: row.skirmish_wins == null ? null : Number(row.skirmish_wins),
      skirmishLosses: row.skirmish_losses == null ? null : Number(row.skirmish_losses),
      skirmishDraws: row.skirmish_draws == null ? null : Number(row.skirmish_draws),
      skirmishSurvivedBattles: row.skirmish_survived_battles == null ? null : Number(row.skirmish_survived_battles),
      skirmishFrags: row.skirmish_frags == null ? null : Number(row.skirmish_frags),
      skirmishDamageDealt: row.skirmish_damage_dealt == null ? null : Number(row.skirmish_damage_dealt),
      skirmishSpotted: row.skirmish_spotted == null ? null : Number(row.skirmish_spotted),
      skirmishCapturePoints: row.skirmish_capture_points == null ? null : Number(row.skirmish_capture_points),
      skirmishDroppedCapturePoints: row.skirmish_dropped_capture_points == null ? null : Number(row.skirmish_dropped_capture_points),
      skirmishBattleAvgXp: row.skirmish_battle_avg_xp == null ? null : Number(row.skirmish_battle_avg_xp),
      skirmishXp: row.skirmish_xp == null ? null : Number(row.skirmish_xp),
      fortifiedBattles: row.fortified_battles == null ? null : Number(row.fortified_battles),
      fortifiedWins: row.fortified_wins == null ? null : Number(row.fortified_wins),
      fortifiedLosses: row.fortified_losses == null ? null : Number(row.fortified_losses),
      fortifiedDraws: row.fortified_draws == null ? null : Number(row.fortified_draws),
      fortifiedSurvivedBattles: row.fortified_survived_battles == null ? null : Number(row.fortified_survived_battles),
      fortifiedFrags: row.fortified_frags == null ? null : Number(row.fortified_frags),
      fortifiedDamageDealt: row.fortified_damage_dealt == null ? null : Number(row.fortified_damage_dealt),
      fortifiedSpotted: row.fortified_spotted == null ? null : Number(row.fortified_spotted),
      fortifiedCapturePoints: row.fortified_capture_points == null ? null : Number(row.fortified_capture_points),
      fortifiedDroppedCapturePoints: row.fortified_dropped_capture_points == null ? null : Number(row.fortified_dropped_capture_points),
      fortifiedBattleAvgXp: row.fortified_battle_avg_xp == null ? null : Number(row.fortified_battle_avg_xp),
      fortifiedXp: row.fortified_xp == null ? null : Number(row.fortified_xp),
      epicBattles: row.epic_battles == null ? null : Number(row.epic_battles),
      epicWins: row.epic_wins == null ? null : Number(row.epic_wins),
      epicLosses: row.epic_losses == null ? null : Number(row.epic_losses),
      epicDraws: row.epic_draws == null ? null : Number(row.epic_draws),
      epicSurvivedBattles: row.epic_survived_battles == null ? null : Number(row.epic_survived_battles),
      epicFrags: row.epic_frags == null ? null : Number(row.epic_frags),
      epicDamageDealt: row.epic_damage_dealt == null ? null : Number(row.epic_damage_dealt),
      epicSpotted: row.epic_spotted == null ? null : Number(row.epic_spotted),
      epicCapturePoints: row.epic_capture_points == null ? null : Number(row.epic_capture_points),
      epicDroppedCapturePoints: row.epic_dropped_capture_points == null ? null : Number(row.epic_dropped_capture_points),
      epicBattleAvgXp: row.epic_battle_avg_xp == null ? null : Number(row.epic_battle_avg_xp),
      epicXp: row.epic_xp == null ? null : Number(row.epic_xp),
      falloutBattles: row.fallout_battles == null ? null : Number(row.fallout_battles),
      falloutWins: row.fallout_wins == null ? null : Number(row.fallout_wins),
      falloutLosses: row.fallout_losses == null ? null : Number(row.fallout_losses),
      falloutDraws: row.fallout_draws == null ? null : Number(row.fallout_draws),
      falloutSurvivedBattles: row.fallout_survived_battles == null ? null : Number(row.fallout_survived_battles),
      falloutFrags: row.fallout_frags == null ? null : Number(row.fallout_frags),
      falloutDamageDealt: row.fallout_damage_dealt == null ? null : Number(row.fallout_damage_dealt),
      falloutSpotted: row.fallout_spotted == null ? null : Number(row.fallout_spotted),
      falloutCapturePoints: row.fallout_capture_points == null ? null : Number(row.fallout_capture_points),
      falloutDroppedCapturePoints: row.fallout_dropped_capture_points == null ? null : Number(row.fallout_dropped_capture_points),
      falloutBattleAvgXp: row.fallout_battle_avg_xp == null ? null : Number(row.fallout_battle_avg_xp),
      falloutXp: row.fallout_xp == null ? null : Number(row.fallout_xp),
      rankedBattles: row.ranked_battles == null ? null : Number(row.ranked_battles),
      rankedWins: row.ranked_wins == null ? null : Number(row.ranked_wins),
      rankedLosses: row.ranked_losses == null ? null : Number(row.ranked_losses),
      rankedDraws: row.ranked_draws == null ? null : Number(row.ranked_draws),
      rankedSurvivedBattles: row.ranked_survived_battles == null ? null : Number(row.ranked_survived_battles),
      rankedFrags: row.ranked_frags == null ? null : Number(row.ranked_frags),
      rankedDamageDealt: row.ranked_damage_dealt == null ? null : Number(row.ranked_damage_dealt),
      rankedSpotted: row.ranked_spotted == null ? null : Number(row.ranked_spotted),
      rankedCapturePoints: row.ranked_capture_points == null ? null : Number(row.ranked_capture_points),
      rankedDroppedCapturePoints: row.ranked_dropped_capture_points == null ? null : Number(row.ranked_dropped_capture_points),
      rankedBattleAvgXp: row.ranked_battle_avg_xp == null ? null : Number(row.ranked_battle_avg_xp),
      rankedXp: row.ranked_xp == null ? null : Number(row.ranked_xp),
      cwAbsoluteBattles: row.cw_absolute_battles == null ? null : Number(row.cw_absolute_battles),
      cwAbsoluteWins: row.cw_absolute_wins == null ? null : Number(row.cw_absolute_wins),
      cwAbsoluteLosses: row.cw_absolute_losses == null ? null : Number(row.cw_absolute_losses),
      cwAbsoluteDraws: row.cw_absolute_draws == null ? null : Number(row.cw_absolute_draws),
      cwAbsoluteSurvivedBattles: row.cw_absolute_survived_battles == null ? null : Number(row.cw_absolute_survived_battles),
      cwAbsoluteFrags: row.cw_absolute_frags == null ? null : Number(row.cw_absolute_frags),
      cwAbsoluteDamageDealt: row.cw_absolute_damage_dealt == null ? null : Number(row.cw_absolute_damage_dealt),
      cwAbsoluteSpotted: row.cw_absolute_spotted == null ? null : Number(row.cw_absolute_spotted),
      cwAbsoluteCapturePoints: row.cw_absolute_capture_points == null ? null : Number(row.cw_absolute_capture_points),
      cwAbsoluteDroppedCapturePoints: row.cw_absolute_dropped_capture_points == null ? null : Number(row.cw_absolute_dropped_capture_points),
      cwAbsoluteBattleAvgXp: row.cw_absolute_battle_avg_xp == null ? null : Number(row.cw_absolute_battle_avg_xp),
      cwAbsoluteXp: row.cw_absolute_xp == null ? null : Number(row.cw_absolute_xp),
      cwChampionBattles: row.cw_champion_battles == null ? null : Number(row.cw_champion_battles),
      cwChampionWins: row.cw_champion_wins == null ? null : Number(row.cw_champion_wins),
      cwChampionLosses: row.cw_champion_losses == null ? null : Number(row.cw_champion_losses),
      cwChampionDraws: row.cw_champion_draws == null ? null : Number(row.cw_champion_draws),
      cwChampionSurvivedBattles: row.cw_champion_survived_battles == null ? null : Number(row.cw_champion_survived_battles),
      cwChampionFrags: row.cw_champion_frags == null ? null : Number(row.cw_champion_frags),
      cwChampionDamageDealt: row.cw_champion_damage_dealt == null ? null : Number(row.cw_champion_damage_dealt),
      cwChampionSpotted: row.cw_champion_spotted == null ? null : Number(row.cw_champion_spotted),
      cwChampionCapturePoints: row.cw_champion_capture_points == null ? null : Number(row.cw_champion_capture_points),
      cwChampionDroppedCapturePoints: row.cw_champion_dropped_capture_points == null ? null : Number(row.cw_champion_dropped_capture_points),
      cwChampionBattleAvgXp: row.cw_champion_battle_avg_xp == null ? null : Number(row.cw_champion_battle_avg_xp),
      cwChampionXp: row.cw_champion_xp == null ? null : Number(row.cw_champion_xp),
      cwMiddleBattles: row.cw_middle_battles == null ? null : Number(row.cw_middle_battles),
      cwMiddleWins: row.cw_middle_wins == null ? null : Number(row.cw_middle_wins),
      cwMiddleLosses: row.cw_middle_losses == null ? null : Number(row.cw_middle_losses),
      cwMiddleDraws: row.cw_middle_draws == null ? null : Number(row.cw_middle_draws),
      cwMiddleSurvivedBattles: row.cw_middle_survived_battles == null ? null : Number(row.cw_middle_survived_battles),
      cwMiddleFrags: row.cw_middle_frags == null ? null : Number(row.cw_middle_frags),
      cwMiddleDamageDealt: row.cw_middle_damage_dealt == null ? null : Number(row.cw_middle_damage_dealt),
      cwMiddleSpotted: row.cw_middle_spotted == null ? null : Number(row.cw_middle_spotted),
      cwMiddleCapturePoints: row.cw_middle_capture_points == null ? null : Number(row.cw_middle_capture_points),
      cwMiddleDroppedCapturePoints: row.cw_middle_dropped_capture_points == null ? null : Number(row.cw_middle_dropped_capture_points),
      cwMiddleBattleAvgXp: row.cw_middle_battle_avg_xp == null ? null : Number(row.cw_middle_battle_avg_xp),
      cwMiddleXp: row.cw_middle_xp == null ? null : Number(row.cw_middle_xp),
    });
  }
  return out;
}
