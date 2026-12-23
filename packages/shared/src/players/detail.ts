import type { PlayerClanHistoryFull } from "../clans/player-history";
import type {
  PeriodStats,
  PlayerDerivedStats,
} from "./derived-stats";
import type { LiftDragByMetric } from "./lift-drag";
import type { PlayerMarkProgress } from "./mark-progress";
import type { RatingHistoryPoint } from "./rating-history";
import type { Stats } from "./stats";
import type { StrongholdStats } from "./stronghold-stats";
import type { PlayerValuation } from "./valuation";

export type StrongholdPeriodStats = {
  h24: StrongholdStats | null;
  d7: StrongholdStats | null;
  d30: StrongholdStats | null;
};

export type StrongholdModeData = {
  current: StrongholdStats | null;
  periods: StrongholdPeriodStats;
};

// One entry per non-random game mode shown on the player page, keyed by the
// domain mode name (the WG snapshot column prefixes), not by UI tab id.
//
// The first eight are live modes read out of the snapshot series, so they carry
// periods. The five after them are modes nobody can play any more, read from
// `*_player_archived_modes`: their totals are finished, so their periods are
// structurally empty rather than merely unknown, and a player who never played
// one has no entry at all rather than an entry full of zeroes. That absence is
// what lets the profile offer a tab only where there is something behind it.
export type PlayerStrongholdModes = {
  skirmish: StrongholdModeData;
  fortified: StrongholdModeData;
  epic: StrongholdModeData;
  ranked: StrongholdModeData;
  fallout: StrongholdModeData;
  cwAbsolute: StrongholdModeData;
  cwChampion: StrongholdModeData;
  cwMiddle: StrongholdModeData;
  clan: StrongholdModeData | null;
  company: StrongholdModeData | null;
  team: StrongholdModeData | null;
  regularTeam: StrongholdModeData | null;
  historical: StrongholdModeData | null;
};

// The player detail resource: everything the player page tabs render and the
// `GET /api/[region]/players/[nickname]` endpoint exposes. All tank-breakdown
// derivations (stats grid, lift/drag, vehicle rows) are computed server-side
// (core `players/detail`) so the payload carries values, never the
// encyclopedia or expected-value tables. `liftDrag` and `ratingHistory` carry
// all three metrics, so the payload is metric-agnostic (and the page cacheable);
// the client selects the active metric from its rating-metric cookie.
/** A name a player (or clan) used before its current one, with when we observed
 * it stop being current. Newest first. */
export type NameHistoryEntry = { nickname: string; recordedAt: Date };

export type PlayerDetailData = {
  player: {
    accountId: number;
    nickname: string;
    createdAt: Date;
    /** Null when the account has no battle to date: never played, or never
     * fetched (see `lastBattleOrNull`, which is what maps both to null). */
    lastBattleAt: Date | null;
    /** When the player last left the game (Wargaming's `logout_at`), as of
     * our last read of the account. Null until a read has recorded it;
     * optional because payloads cached before the field existed lack it. */
    logoutAt?: Date | null;
    updatedAt: Date;
  };
  /** Previous nicknames of this account, newest first (empty until a rename is
   * observed; WG exposes no historical names). */
  nameHistory: NameHistoryEntry[];
  // This account belongs to an active (and non-anonymous) unicum.gg supporter,
  // for the supporter badge on the player header.
  isSupporter: boolean;
  // The owner has connected this account on the site (Wargaming.net ID sign-in),
  // for the verified badge.
  isVerified: boolean;
  /**
   * The languages the player chose to add in their settings (a supporter's
   * option), shown beside the ones inferred from their clan history and told
   * apart from them. Optional because the payload is cached: one written
   * before the field existed must still read.
   */
  spokenLanguages?: string[];
  /**
   * Whether the account's owner boosts the unicum.gg Discord server, which the
   * profile wears as a crest. Optional for the reason `spokenLanguages` is.
   */
  isBooster?: boolean;
  // The Twitch login of this account's linked channel (for the streamer badge's
  // link), or null when the account is not a streamer.
  twitchLogin: string | null;
  /**
   * Tournament honours, for the winner's crest.
   *
   * Read off the denormalised player columns rather than the archive: a crest
   * is drawn beside a nickname everywhere, and resolving it would walk every
   * roster ever mirrored. `featuredWins` is separate because Wargaming's own
   * flag is what tells a branded championship from a nightly gold ladder.
   */
  tournamentWins: number;
  tournamentFeaturedWins: number;
  /** The win worth naming in the tooltip: a featured event when there is one,
   * else the most recent. */
  tournamentBestTitle: string | null;
  /**
   * The best Onslaught rank this account has ever held: `legend`, `champion`,
   * or null for the overwhelming majority who have never been on the board.
   * Denormalised for the same reason as the tournament wins above.
   */
  onslaughtBestTier: string | null;
  /** The best position held, across every season captured. */
  onslaughtBestRank: number | null;
  /** How many distinct seasons they were ranked in. */
  onslaughtSeasons: number;
  current: Stats;
  periods: PeriodStats;
  derived: PlayerDerivedStats;
  // Count of tanks the player has battles in — a single number so the "Tanks"
  // tab can show "Tanks (N)" without shipping the (heavy) per-tank list, which
  // lives on its own `/tanks` endpoint and loads on demand.
  tankCount: number;
  /** Distinct medals earned, for the "Achievements (N)" tab label. */
  achievementCount: number;
  /**
   * Tournaments entered, for the "Tournaments (N)" tab label.
   *
   * A count rather than the record itself, for the reason `tankCount` is one:
   * the tab's payload joins across the whole archive and loads on demand, and
   * the label has to be right on every section, not only once the reader is
   * already inside the tab.
   */
  tournamentCount: number;
  /**
   * Maneuvers editions this account held a place on, which decides whether the
   * mode row offers the tab. Optional for the reason `battleCount` is: an entry
   * cached before the field existed is served without it.
   */
  maneuversEditions?: number;
  /**
   * Battles shared through the mod that this account fought, for the
   * "Battles (N)" tab label. Optional because the payload is cached as JSON,
   * and an entry written before this field existed is served without it.
   */
  battleCount?: number;
  /**
   * The owner keeps their battle list to themselves. `battleCount` is then
   * absent, and the Battles tab answers its owner alone.
   */
  battlesHidden?: boolean;
  // What the garage would cost to rebuild at the official store, computed from
  // the vehicle rows. See `./valuation`.
  valuation: PlayerValuation;
  liftDrag: LiftDragByMetric;
  // Marks of Excellence and Marks of Mastery across the garage, plus the
  // vehicles the player's current form puts within reach of their next mark.
  // Optional so a payload cached under the previous shape (the detail cache is
  // a 60s TTL, so at most one minute of them) reads as absent rather than
  // crashing the panel.
  markProgress?: PlayerMarkProgress;
  ratingHistory: RatingHistoryPoint[];
  clanHistory: PlayerClanHistoryFull;
  strongholds: PlayerStrongholdModes;
};

export const EMPTY_CLAN_HISTORY: PlayerClanHistoryFull = {
  currentStint: null,
  pastStints: [],
  totalClans: 0,
  timeInClansSeconds: 0,
};
