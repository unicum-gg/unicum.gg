import { readSpokenLanguages } from "@unicum.gg/core/languages/spoken";
import { discoverPlayersBackground } from "@unicum.gg/core/discovery/players";
import { erasureReasonOf } from "@unicum.gg/core/erasure/erase";
import { allowsColdAssembly } from "@unicum.gg/core/wargaming/client";
import {
  RatingMetric,
  buildPlayerDerivedStats,
  type PeriodStats,
  type PlayerDerivedStats,
  buildLiftDrag,
  buildPlayerTankRows,
  type LiftDrag,
  type Player,
  type PlayerSnapshot,
  type PlayerClanHistoryFull,
  EMPTY_CLAN_HISTORY,
  type PlayerDetailData,
  type StrongholdModeData,
  type PlayerStrongholdModes,
  PlayerArchivedMode,
  lastBattleOrNull,
} from "@unicum.gg/shared";
import {
  cwAbsoluteStatsFromSnapshot,
  cwChampionStatsFromSnapshot,
  cwMiddleStatsFromSnapshot,
  diffStrongholdStats,
  epicStatsFromSnapshot,
  falloutStatsFromSnapshot,
  fortifiedStatsFromSnapshot,
  rankedStatsFromSnapshot,
  applyGarageMarks,
  recordCurrentSnapshot,
  skirmishStatsFromSnapshot,
  statsFromSnapshot,
  type Stats,
  type StrongholdStats,
} from "@unicum.gg/core/players";
import { traced, tracedSync } from "@unicum.gg/core/lib/perf-trace";
import { isAccountPublicSupporter } from "@unicum.gg/core/subscription";
import {
  getAccountTwitchLogin,
  isAccountBooster,
  isAccountVerified,
} from "@unicum.gg/core/players/badges";
import { getPlayerNameHistory } from "@unicum.gg/core/players/name-history";
import { resolveAccountByNickname } from "@unicum.gg/core/players/resolve-account";
import {
  type PlayerInitialData,
  loadPlayerInitialData,
} from "@unicum.gg/core/players/initial-data";
import {
  getRatingHistory,
  type RatingHistoryPoint,
} from "@unicum.gg/core/players/rating-history";
import {
  tankSnapshotsToTankStats,
  type TankSnapshotMap,
} from "@unicum.gg/core/players/tanks";
import { tankPeriod } from "@unicum.gg/core/players/tank-periods";
import { accountPeriodDiff } from "@unicum.gg/core/players/stat-window";
import {
  loadPlayerClanHistoryFromWG,
  storePlayerClanHistory,
  withDisbandedFlags,
} from "@unicum.gg/core/players/clan-history";
import {
  getAccountWTR,
  getPlayerInfo,
} from "@unicum.gg/core/wargaming/wot/accounts";
import { getTanksStats } from "@unicum.gg/core/wargaming/wot/tanks";
import type { Region } from "@unicum.gg/wargaming";
import { countEarnedAchievements } from "@unicum.gg/core/players/achievements";
import { countPlayerTournaments } from "@unicum.gg/core/tournaments/read";
import { countPlayerBattles } from "@unicum.gg/core/battles/read";
import { countPlayerManeuversEditions } from "@unicum.gg/core/maneuvers/count";
import { isBattlesHidden } from "@unicum.gg/core/battles/privacy";
import { getVehicleEncyclopedia } from "@unicum.gg/core/wargaming/wot/tanks/encyclopedia";
import { getAllTankSpecs } from "@unicum.gg/core/wargaming/wot/tanks/specs";
import {
  getWN8ExpectedValues,
  getWNXExpectedValues,
} from "@unicum.gg/core/wargaming/wot/wn-expected";
import type {
  TankStats,
  TankStatsWithModes,
} from "@unicum.gg/core/wargaming/wot/tanks";
import { computePlayerValuation, type TankEconomics } from "@unicum.gg/shared";
import { loadPlayerGarage } from "@unicum.gg/core/players/garage";
import { buildPlayerMarkProgress, withTankMarkReach } from "@unicum.gg/shared";
import { getTankMoeByRegion } from "@unicum.gg/core/moe";

// The client-safe shapes (`PlayerDetailData`, the stronghold-mode types) and
// the pure `EMPTY_CLAN_HISTORY` const live in `@unicum.gg/shared/players/detail`;
// re-exported here for back-compat. This module keeps the server-side builders.
export * from "@unicum.gg/shared/players/detail";

/**
 * Assembles the player detail from already-resolved inputs. Shared by the
 * player page SSR (which resolves them via its stale-while-revalidate flow,
 * falling back to live WG fetches on a cold DB) and by `loadPlayerDetail`
 * below (DB-only path for the API), so both produce the exact same payload.
 */
export async function buildPlayerDetail(args: {
  region: Region;
  accountId: number;
  player: Player;
  latest: PlayerSnapshot;
  tanks: TankStats[];
  clanHistory: PlayerClanHistoryFull;
  initial: PlayerInitialData;
}): Promise<PlayerDetailData> {
  const { region, accountId, player, latest, tanks, initial } = args;
  // Started before the block below rather than joining it: one indexed read
  // of a handful of supporter rows, with nothing to wait for.
  const spokenRead = readSpokenLanguages(region, [accountId]);
  // Same shape: one indexed join, for the booster crest.
  const boosterRead = isAccountBooster(region, accountId).catch(() => false);

  const [
    // Whether each of those clans still exists is resolved here rather than
    // taken from the stored history, which was written whenever this player was
    // last refreshed and cannot know about a clan that ended since. In the
    // parallel block because this is the busiest endpoint on the site and the
    // lookup has nothing to wait for.
    clanHistory,
    encyclopedia,
    wn8Expected,
    wnxExpected,
    ratingHistory,
    specs,
    isSupporter,
    nameHistory,
    isVerified,
    twitchLogin,
    achievementCount,
    tournamentCount,
    battleCount,
    maneuversEditions,
    moeThresholds,
    garage,
    battlesHidden,
    // Spanned individually, and the batch spanned around them, because the only
    // figure this endpoint ever published about itself was its own total. The
    // six catalogue reads at the head of the list are the ones worth telling
    // apart: each is a process-wide cached read that answers in microseconds
    // when warm and walks a table when it is not, so a cold one hides inside
    // this batch looking exactly like a slow database.
  ] = await traced("detail parallel reads", () =>
    Promise.all([
      traced("clanDisbandedFlags", () =>
        withDisbandedFlags(region, args.clanHistory),
      ),
      traced("encyclopedia", () => getVehicleEncyclopedia(region)),
      traced("wn8Expected", () => getWN8ExpectedValues()),
      traced("wnxExpected", () => getWNXExpectedValues()),
      traced("ratingHistory", () => getRatingHistory(region, player.id)),
      traced("tankSpecs", () => getAllTankSpecs()),
      isAccountPublicSupporter(region, accountId),
      getPlayerNameHistory(region, accountId),
      isAccountVerified(region, accountId),
      getAccountTwitchLogin(region, accountId),
      // Distinct medals earned, for the "Achievements (N)" tab label. Reads the
      // denormalised column rather than counting the jsonb map, so it is a
      // primary-key lookup on a table with one row per player, and it rides in
      // the parallel batch the detail already makes.
      countEarnedAchievements(region, player.id),
      // Tournaments entered, for the "Tournaments (N)" tab label. An index scan
      // on the roster's `account_id`, so it rides this batch like the medal count
      // above rather than making the tab's own read happen on every section.
      countPlayerTournaments(region, accountId),
      // Battles shared through the mod, for the "Battles (N)" tab label. Same
      // reasoning as the tournaments above: the GIN index on `player_ids`
      // answers it in milliseconds, and the label belongs on every section.
      countPlayerBattles(region, accountId),
      // Maneuvers editions ranked in, which decides whether the mode row offers
      // the tab at all. Same index scan shape as the two above.
      countPlayerManeuversEditions(region, accountId),
      // The region's Marks of Excellence bars, for the profile's marks panel.
      // A cached catalogue read (see `@unicum.gg/core/moe`), so it rides here
      // without adding a scan per profile view.
      traced("moeThresholds", () => getTankMoeByRegion(region)),
      // The account's own garage, when its owner has signed in with
      // Wargaming.net ID. A primary-key range read on a table holding a few
      // hundred rows per verified account, so it rides this batch rather than
      // costing the profile a round trip, and it answers null for everybody
      // else.
      traced("garage", () => loadPlayerGarage(region, accountId)),
      // The owner may keep their battle list to themselves, and then the count
      // goes too: "Battles (312)" on a tab that refuses to list them would
      // still say how much they play the modes they asked to keep quiet.
      isBattlesHidden(`${region}-${accountId}`),
    ]),
  );
  // Lite economics map for the vehicle rows' account-value fields.
  const economics = tracedSync("economicsMap", () => {
    const map = new Map<number, TankEconomics>();
    for (const [tankId, s] of specs) {
      map.set(tankId, {
        buyGold: s.buyGold,
        buyCredits: s.buyCredits,
        researchXp: s.researchXp,
      });
    }
    return map;
  });

  const current = statsFromSnapshot(latest);
  // The account's own diff, kept for PR and WTR (see `accountPeriodDiff`).
  const accountDiff = (baseline: PlayerSnapshot | null) =>
    accountPeriodDiff(latest, baseline);
  // Every other counter of a period column, and the per-vehicle breakdown its
  // tier, damage and ratings are computed from, is one diff of the vehicles
  // (see `tankPeriod`): Wargaming refreshes the account only at logout, so the
  // vehicles are the side that is current during a session.
  // Spanned because it is the heaviest pure-CPU block here: three diffs over
  // every vehicle the account owns, and a large garage is a thousand of them.
  const windows = tracedSync("tankPeriods", () => ({
    h24: tankPeriod(
      tanks,
      initial.periodTankSnapshots.h24,
      accountDiff(initial.periodSnapshots.h24),
    ),
    d7: tankPeriod(
      tanks,
      initial.periodTankSnapshots.d7,
      accountDiff(initial.periodSnapshots.d7),
    ),
    d30: tankPeriod(
      tanks,
      initial.periodTankSnapshots.d30,
      accountDiff(initial.periodSnapshots.d30),
    ),
  }));
  const periods: PeriodStats = {
    h24: windows.h24?.stats ?? null,
    d7: windows.d7?.stats ?? null,
    d30: windows.d30?.stats ?? null,
  };
  const periodTanks = {
    h24: windows.h24?.tanks ?? null,
    d7: windows.d7?.tanks ?? null,
    d30: windows.d30?.tanks ?? null,
  };

  /**
   * The modes that ended, in the payload's shape.
   *
   * A finished record has a total and no periods, so `periods` is three nulls
   * rather than three zeroes: nothing was measured over those windows, and the
   * panel reads a null as "no reading" where it reads a zero as "no battles".
   * Absent entirely where the account never played the mode.
   */
  function archivedModes(
    stats: Map<PlayerArchivedMode, StrongholdStats>,
  ): Pick<
    PlayerStrongholdModes,
    "clan" | "company" | "team" | "regularTeam" | "historical"
  > {
    const read = (m: PlayerArchivedMode): StrongholdModeData | null => {
      const current = stats.get(m);
      return current
        ? { current, periods: { h24: null, d7: null, d30: null } }
        : null;
    };
    return {
      clan: read(PlayerArchivedMode.Clan),
      company: read(PlayerArchivedMode.Company),
      team: read(PlayerArchivedMode.TeamBattles),
      regularTeam: read(PlayerArchivedMode.PermanentTeams),
      historical: read(PlayerArchivedMode.Historical),
    };
  }

  function mode(
    fromSnap: (s: PlayerSnapshot) => StrongholdStats | null,
    /** The mode's total experience, which the period average is built from
     * (see `diffStrongholdStats`). */
    xpOf: (s: PlayerSnapshot) => number | null | undefined,
  ): StrongholdModeData {
    const current = fromSnap(latest);
    function diffFor(snap: PlayerSnapshot | null): StrongholdStats | null {
      if (!current || !snap) return null;
      const past = fromSnap(snap);
      return past !== null
        ? diffStrongholdStats(current, past, {
            curr: xpOf(latest),
            prev: xpOf(snap),
          })
        : null;
    }
    return {
      current,
      periods: {
        h24: diffFor(initial.periodSnapshots.h24),
        d7: diffFor(initial.periodSnapshots.d7),
        d30: diffFor(initial.periodSnapshots.d30),
      },
    };
  }

  const derived = tracedSync("derivedStats", () =>
    buildPlayerDerivedStats(
      current,
      periods,
      tanks,
      periodTanks,
      encyclopedia,
      wn8Expected,
      wnxExpected,
    ),
  );
  // Where each vehicle's own combined damage sits against the region's mark
  // bars, attached to the rows rather than computed twice: the panel's reach
  // list and the Tanks tab's mark column are the same arithmetic asked of
  // different subsets, and two of it is two answers waiting to disagree.
  const recent = recentTankStats(tanks, initial.periodTankSnapshots.d30);
  const vehicles = tracedSync("tankRows", () =>
    withTankMarkReach(
      buildPlayerTankRows(
        tanks,
        encyclopedia,
        wn8Expected,
        wnxExpected,
        economics,
        garage?.tankIds ?? null,
      ),
      tanks,
      recent,
      moeThresholds,
    ),
  );

  // Marks, mastery and the vehicles playing above their gun. Pure arithmetic
  // over rows the payload already holds: `vehicles` carries the marks, the
  // badges and the mark reach attached above.
  const markProgress = tracedSync("markProgress", () =>
    buildPlayerMarkProgress(vehicles),
  );

  return {
    player: {
      accountId,
      nickname: player.nickname,
      createdAt: player.createdAt ?? new Date(0),
      lastBattleAt: lastBattleOrNull(player.lastBattleAt),
      logoutAt: player.logoutAt,
      updatedAt: player.lastSeenAt,
    },
    nameHistory,
    isSupporter,
    isVerified,
    twitchLogin,
    spokenLanguages: (await spokenRead).get(accountId) ?? [],
    isBooster: await boosterRead,
    // Straight off the player row, written when a tournament settles.
    tournamentWins: player.tournamentWins,
    tournamentFeaturedWins: player.tournamentFeaturedWins,
    tournamentBestTitle: player.tournamentBestTitle,
    // Likewise, written by the Onslaught crest pass. The profile header draws
    // its own badge row rather than going through `PlayerBadges`, so the crest
    // has to reach it through the payload like the tournament one beside it.
    onslaughtBestTier: player.onslaughtBestTier,
    onslaughtBestRank: player.onslaughtBestRank,
    onslaughtSeasons: player.onslaughtSeasons,
    current,
    periods,
    derived,
    tankCount: vehicles.length,
    achievementCount,
    tournamentCount,
    maneuversEditions,
    ...(battlesHidden ? { battlesHidden } : { battleCount }),
    valuation: computePlayerValuation(vehicles, region, garage?.verifiedAt),
    markProgress,
    liftDrag: tracedSync("liftDrag", () => ({
      wn7: buildLiftDrag(
        tanks,
        encyclopedia,
        wn8Expected,
        wnxExpected,
        RatingMetric.Wn7,
      ),
      wn8: buildLiftDrag(
        tanks,
        encyclopedia,
        wn8Expected,
        wnxExpected,
        RatingMetric.Wn8,
      ),
      wnx: buildLiftDrag(
        tanks,
        encyclopedia,
        wn8Expected,
        wnxExpected,
        RatingMetric.Wnx,
      ),
    })),
    ratingHistory: ratingHistory.points,
    clanHistory,
    strongholds: {
      skirmish: mode(skirmishStatsFromSnapshot, (s) => s.skirmishXp),
      fortified: mode(fortifiedStatsFromSnapshot, (s) => s.fortifiedXp),
      epic: mode(epicStatsFromSnapshot, (s) => s.epicXp),
      ranked: mode(rankedStatsFromSnapshot, (s) => s.rankedXp),
      fallout: mode(falloutStatsFromSnapshot, (s) => s.falloutXp),
      cwAbsolute: mode(cwAbsoluteStatsFromSnapshot, (s) => s.cwAbsoluteXp),
      cwChampion: mode(cwChampionStatsFromSnapshot, (s) => s.cwChampionXp),
      cwMiddle: mode(cwMiddleStatsFromSnapshot, (s) => s.cwMiddleXp),
      // Finished records, so a total and no periods. Null where the account
      // never played the mode, which is what keeps its tab off the nav.
      ...archivedModes(initial.archivedModes),
    },
  };
}

/**
 * DB-only loader for the player detail endpoint: serves whatever the tracker
 * has cached and never falls back to live WG fetches (page hits enqueue
 * refreshes; the API just reads). Returns null when the player is unknown or
 * has no snapshot yet.
 */
export async function loadPlayerDetail(
  region: Region,
  nickname: string,
): Promise<PlayerDetailData | null> {
  const initial = await loadPlayerInitialData(region, { nickname });
  if (!initial.player || !initial.latestSnapshot) return null;
  // The fleet's marks over the snapshots', because a snapshot only carries
  // what was true the last time that tank was played. See `applyGarageMarks`.
  const detailTanks = tankSnapshotsToTankStats(initial.latestTankSnapshots);
  await applyGarageMarks(region, initial.player.accountId, detailTanks);
  return buildPlayerDetail({
    region,
    accountId: initial.player.accountId,
    player: initial.player,
    latest: initial.latestSnapshot,
    tanks: detailTanks,
    clanHistory: initial.clanHistory?.data ?? EMPTY_CLAN_HISTORY,
    initial,
  });
}

/**
 * The per-tank form of the last 30 days, or null when there is no such thing.
 *
 * What the mark estimate compares against: Wargaming scores a mark on a rolling
 * window of recent battles, so a 30-day average is the closer analogue of it
 * than a career one. The same diff as the profile's 30-day column, so the two
 * cannot disagree, and null rather than the lifetime array when there is no
 * baseline: labelling a career average as 30-day form is the one mistake here
 * that cannot be seen in the output.
 */
export function recentTankStats(
  tanks: TankStats[],
  baselineTanks: TankSnapshotMap,
): TankStats[] | null {
  return tankPeriod(tanks, baselineTanks, null)?.tanks ?? null;
}
export enum PlayerDetailLiveStatus {
  /** Full detail payload available. */
  Found = "found",
  /** WG resolves the nickname but the account is locked (info is null). */
  Locked = "locked",
  /** WG doesn't know the nickname on this region. */
  Unknown = "unknown",
  /**
   * The account exists and we have not fetched it yet, on a realm that will
   * not fetch it while a reader waits (`allowsColdAssembly`). Distinct from
   * `Unknown`, which says nobody carries this name: here somebody does, the
   * pipeline holds the row, and the answer is "ask again later" rather than a
   * 404 a client would cache against a player who is real.
   */
  Pending = "pending",
  /**
   * The account is in `account_erasures`: its owner removed their profile
   * from the site, or Wargaming deleted it while its name still resolves.
   * Never assembled, since reading it afresh is exactly what was objected to
   * (and the database would refuse the row anyway).
   */
  Removed = "removed",
}

export type PlayerDetailLiveResult =
  | { status: PlayerDetailLiveStatus.Found; detail: PlayerDetailData }
  | {
      status: PlayerDetailLiveStatus.Locked;
      accountId: number;
      nickname: string;
    }
  | {
      status: PlayerDetailLiveStatus.Removed;
      accountId: number;
      nickname: string;
    }
  | { status: PlayerDetailLiveStatus.Unknown }
  | { status: PlayerDetailLiveStatus.Pending };

/**
 * Stale-while-revalidate loader for the player detail endpoint (the flow the
 * player page used to run inline). DB first: a player with at least one
 * snapshot renders immediately from cache (a missing clan history backfills in
 * the background and LiveSync refetches when it lands). On a cold DB, resolve the
 * account on WG, fetch live, and record a snapshot, which also starts tracking
 * the player. `Locked` when WG resolves the nickname but returns no account
 * data (an account locked by Wargaming), `Unknown` when nothing resolves the
 * nickname at all.
 *
 * Which account a nickname names is `resolveAccountByNickname`'s answer, past
 * names included. A cold assembly runs only for a name somebody carries TODAY:
 * a past one is served from what we already hold, or not at all.
 */
export async function loadPlayerDetailLive(
  region: Region,
  nickname: string,
): Promise<PlayerDetailLiveResult> {
  // Who this nickname belongs to, and what we already hold about them. The
  // four sources and the order they are asked in live in `resolve-account`.
  const resolved = await traced("resolveAccount", () =>
    resolveAccountByNickname(region, nickname),
  );
  if (resolved === null) return { status: PlayerDetailLiveStatus.Unknown };
  const { accountId, initial } = resolved;
  const resolvedNickname = resolved.nickname;

  if (initial.player && initial.latestSnapshot) {
    // Cache hit. A stub clan history backfills in the background; LiveSync's
    // SSE triggers a refetch once it is stored.
    if (!initial.clanHistory) {
      void loadPlayerClanHistoryFromWG(region, accountId)
        .then((history) => storePlayerClanHistory(region, accountId, history))
        .catch((err) =>
          console.error("[bg] backfill clan history failed:", err),
        );
    }
    return {
      status: PlayerDetailLiveStatus.Found,
      detail: await buildPlayerDetail({
        region,
        accountId,
        player: initial.player,
        latest: initial.latestSnapshot,
        tanks: tracedSync("toTankStats", () =>
          tankSnapshotsToTankStats(initial.latestTankSnapshots),
        ),
        clanHistory: initial.clanHistory?.data ?? EMPTY_CLAN_HISTORY,
        initial,
      }),
    };
  }

  // An erased account has no row, so it always arrives here rather than at
  // the cache hit above, and the check costs the common path nothing.
  if ((await erasureReasonOf(region, accountId)) !== null) {
    return {
      status: PlayerDetailLiveStatus.Removed,
      accountId,
      nickname: resolvedNickname ?? nickname,
    };
  }

  // A realm with no Wargaming budget of its own never assembles while a reader
  // waits: the call would queue on a 1 rps bucket shared with everybody and be
  // refused at the end of it, having taken the token from the pipeline pass
  // that fills these tables. The account goes to discovery, which is a plain
  // insert and a no-op for one already tracked, and the page says "not yet".
  // See `allowsColdAssembly` for what this cost when it was not here.
  if (!allowsColdAssembly(region)) {
    discoverPlayersBackground(region, [{ accountId }]);
    return { status: PlayerDetailLiveStatus.Pending };
  }

  // Cold DB: fetch everything live from WG and record a snapshot (which also
  // starts tracking the player). Account info comes first and gates the rest:
  // WG's account/list can resolve a nickname whose account/info is null
  // (wiped/deleted account), and the other fetches are expensive to run for
  // nothing (the portal clan history retries through a 1 RPS limiter, which
  // once stretched this 404 to minutes).
  const info = await getPlayerInfo(region, accountId);
  if (!info) {
    return {
      status: PlayerDetailLiveStatus.Locked,
      accountId,
      nickname: resolvedNickname ?? nickname,
    };
  }
  const [fetchedTanks, fetchedWtr, fetchedClanHistory] = await Promise.all([
    getTanksStats(region, accountId).catch((err) => {
      console.warn("[player detail] getTanksStats failed:", err);
      return [] as TankStatsWithModes[];
    }),
    getAccountWTR(region, accountId).catch(() => null),
    loadPlayerClanHistoryFromWG(region, accountId).catch((err) => {
      console.error("[player detail] loadPlayerClanHistoryFromWG failed:", err);
      return EMPTY_CLAN_HISTORY;
    }),
  ]);

  const { player, latest } = await recordCurrentSnapshot(
    region,
    info,
    fetchedWtr,
    fetchedTanks,
  );
  void storePlayerClanHistory(region, accountId, fetchedClanHistory).catch(
    (err) => console.error("[bg] storePlayerClanHistory failed:", err),
  );

  return {
    status: PlayerDetailLiveStatus.Found,
    detail: await buildPlayerDetail({
      region,
      accountId,
      player,
      latest,
      tanks: fetchedTanks,
      clanHistory: fetchedClanHistory,
      initial,
    }),
  };
}
