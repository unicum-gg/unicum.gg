export type PlayerCompetitiveStanding = {
  /** The published row, null while the player is not ranked. */
  board: {
    rating: number;
    rank: number;
    /** Players on the board, so a rank can be read as a share of it. */
    of: number;
    peak: number;
    matches: number;
    wins: number;
    computedAt: Date;
  } | null;
  /**
   * Decided matches of the format the player was on a roster for, and the
   * latest one. Read from the mirror when the player is unranked, which is
   * what lets the page say WHY (too few matches, or none recent).
   */
  matches: number;
  lastMatchAt: Date | null;
};

export type PlayerBoardRow = NonNullable<PlayerCompetitiveStanding["board"]> & {
  lastMatchAt: Date;
};

/**
 * A player's standing from their board row, or, unranked, from the matches the
 * mirror holds for them. Null for a player who never played a decided match of
 * the format, so a caller has nothing to render.
 */
export function playerStanding(
  row: PlayerBoardRow | undefined,
  played: { matches: number; lastMatchAt: Date | null },
): PlayerCompetitiveStanding | null {
  if (row) {
    const { lastMatchAt, ...board } = row;
    return { board, matches: row.matches, lastMatchAt };
  }
  if (played.matches === 0) return null;
  return { board: null, ...played };
}

export type ClanLineupEntry = { accountId: number; nickname: string; rating: number; rank: number };

export type ClanCompetitiveStanding = {
  /** The published row, null while the clan is not ranked. */
  board: {
    rating: number;
    rank: number;
    of: number;
    lineup: ClanLineupEntry[];
    computedAt: Date;
  } | null;
  /** The clan's players on the player board, the lineup being its best. */
  rankedPlayers: number;
};

export type ClanBoardRow = {
  rating: number;
  rank: number;
  players: number;
  of: number;
  lineup: ClanLineupEntry[];
  computedAt: Date;
};

/**
 * A clan's standing from its board row, or from how many of its players are
 * ranked. Null for a clan with no ranked player at all; a clan with a few but
 * short of a lineup gets its count, so the page can say how far it is.
 */
export function clanStanding(
  row: ClanBoardRow | undefined,
  rankedCount: number,
): ClanCompetitiveStanding | null {
  const rankedPlayers = row?.players ?? rankedCount;
  if (!row && rankedPlayers === 0) return null;
  return {
    board: row
      ? {
          rating: row.rating,
          rank: row.rank,
          of: row.of,
          lineup: row.lineup.map((e) => ({
            accountId: e.accountId,
            nickname: e.nickname,
            rating: e.rating,
            rank: e.rank,
          })),
          computedAt: row.computedAt,
        }
      : null,
    rankedPlayers,
  };
}
