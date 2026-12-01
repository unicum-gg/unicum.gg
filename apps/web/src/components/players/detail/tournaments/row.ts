import type {
  TournamentGameMode,
  TournamentStatus,
  TournamentTeamStatus,
} from "@unicum.gg/wargaming";

// The tab's own view of the endpoint's payload. A neutral (non-"use client")
// module, like the tank list's row type: a type crosses the client boundary but
// its declaring module still has to be importable from the server page that
// seeds the tab.

/** One tournament a player entered, and how their team finished. */
export type PlayerTournamentEntry = {
  tournamentId: number;
  title: string;
  status: TournamentStatus;
  gameModes: TournamentGameMode[];
  tierFrom: number | null;
  tierTo: number | null;
  minPlayersInTeam: number;
  maxPlayersInTeam: number;
  startAt: Date;
  prize: string | null;
  /** The organiser's logo. Asia holds a handful of values that are not URLs, so
   * callers test for `http` rather than for null. */
  logoUrl: string | null;
  /** Wargaming's own editorial flag: the championships and series, as against
   * the automated dailies. */
  isFeatured: boolean;
  teamId: number;
  teamTitle: string;
  teamStatus: TournamentTeamStatus;
  isCaptain: boolean;
  /** Where the team finished in the tournament, by the rule its bracket page
   * draws. Null when the tournament placed nothing on it. */
  finalPlace: number | null;
  /** The best place reached in any ONE group, for a team the tournament placed
   * nowhere. Not a tournament result: it is a pool won, or a qualifier topped.
   * Null whenever `finalPlace` is set. */
  groupPlace: number | null;
};

/** Someone this player has shared a tournament roster with. */
export type PlayerTournamentTeammate = {
  accountId: number;
  nickname: string;
  clanTag: string | null;
  clanColor: string | null;
  tournamentWins: number;
  tournamentFeaturedWins: number;
  tournamentBestTitle: string | null;
  isVerified?: boolean;
  isSupporter?: boolean;
  twitchLogin?: string | null;
  together: number;
  lastAt: Date;
};

/** Where the player stands on the tournament rating (7v7 Onslaught). */
export type PlayerTournamentRating = {
  /** The board row, null while unranked. */
  board: {
    rating: number;
    rank: number;
    of: number;
    peak: number;
    matches: number;
    wins: number;
    computedAt: Date;
  } | null;
  matches: number;
  lastMatchAt: Date | null;
};

export type PlayerTournamentRecord = {
  accountId: number;
  nickname: string;
  entries: PlayerTournamentEntry[];
  wins: number;
  teammates: PlayerTournamentTeammate[];
  /** Optional: a payload cached before the field existed carries none. */
  rating?: PlayerTournamentRating | null;
};
