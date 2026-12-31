/**
 * Where one player stands on the boards a profile links to, as the profile's
 * endpoint answers it: pure, so the shape is tested without a database.
 */

/**
 * How deep the tanks board is published: the board page loads its top 1,000,
 * so a place past that is one no reader can find on it. The profile shows the
 * place only within it, as a highlight; "#462,797 of 587,732" (an account
 * measured on 2026-12-31) says nothing a reader can use.
 */
export const TANKS_BOARD_PUBLISHED_DEPTH = 1000;

export type BoardRank = {
  /** 1-based, ties sharing a place. */
  rank: number;
  /** How many the board ranks, the "of N". */
  ranked: number;
};

export type PlayerBoardRanks = {
  /** On the tanks board, by tanks played; null when the account is not on it
   * or sits past its published depth. */
  tanks: (BoardRank & { tanks: number }) | null;
  /** Among the region's streamers by followers; null for an account that
   * streams no channel we track, or one whose followers we have not read. */
  streamer: (BoardRank & { followers: number }) | null;
};

/** The two readings folded into the answer, a missing place dropping its
 * board rather than showing a rank of nothing. */
export function toPlayerBoardRanks(
  tanks: { rank: number | null; ranked: number; tanks: number | null },
  streamer: { rank: number | null; ranked: number; followers: number | null } | null,
): PlayerBoardRanks {
  return {
    tanks:
      tanks.rank != null && tanks.tanks != null && tanks.rank <= TANKS_BOARD_PUBLISHED_DEPTH
        ? { rank: tanks.rank, ranked: tanks.ranked, tanks: tanks.tanks }
        : null,
    streamer:
      streamer && streamer.rank != null && streamer.followers != null
        ? { rank: streamer.rank, ranked: streamer.ranked, followers: streamer.followers }
        : null,
  };
}
