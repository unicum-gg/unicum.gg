/**
 * How a player and a clan are matched: the clan finder (`/clans/finder`, a
 * player looking for a clan) and the clanless board (`/players/clanless`, a
 * clan looking for players) read the same score from the same constants, so the
 * two sides of one pairing can never disagree on how well it fits.
 *
 * The score is computed in SQL (`@unicum.gg/core/recruitment/fit`) over the
 * materialized pools, and these are its inputs, kept here so the page can say
 * in prose what it measured.
 */

/** The game's cap on a clan's roster. A clan at it has no room for anybody. */
export const CLAN_MAX_MEMBERS = 100;

/**
 * Battles in the last thirty days for an account to count as playing: a clan
 * member under it is not part of the clan a recruit would be playing with, and
 * a clanless account under it is not looking for anything.
 */
export const RECRUITMENT_ACTIVE_BATTLES_30D = 20;

/** Active members a clan needs to be listed by the finder at all. */
export const CLAN_FINDER_MIN_ACTIVE = 5;

/**
 * Active members a clan needs to be on the finder's default list (no player
 * given). Higher than the personal floor, because that list is ranked on the
 * median alone and a median of five is one good player and four friends.
 */
export const CLAN_FINDER_LISTED_MIN_ACTIVE = 10;

/** Career battles for a clanless account to be on the board at all. */
export const CLANLESS_MIN_BATTLES = 1000;

/**
 * Thirty-day battles for a clanless account to be on the board: about two a
 * day, which separates a player from an account that logged in once.
 */
export const CLANLESS_MIN_BATTLES_30D = 50;

/**
 * A player who left a clan within this many days is on the board whatever
 * their thirty-day count, provided they played in that window at all. Leaving
 * a clan usually follows a quiet spell, so the floor above dropped exactly the
 * players a recruiter looks for first: one who left yesterday with 10 battles
 * that month and 22,000 in their career was nowhere on the board.
 */
export const CLANLESS_RECENT_LEFT_DAYS = 30;

/**
 * Spread of each axis, in natural-log units of the ratio between the two sides.
 *
 * A rating 20% apart is ln(1.2) = 0.18, one spread, and scores 0.61 on that
 * axis; 50% apart is 2.25 spreads and scores 0.08. The rhythm is far looser,
 * because a player who plays half as much as a clan still plays with it, where
 * a player half as good does not.
 */
export const FIT_LEVEL_SPREAD = 0.18;
export const FIT_ACTIVITY_SPREAD = 0.7;

/**
 * How the three axes combine: `100 x level x (LEVEL + ACTIVITY x activity +
 * LANGUAGE x language)`. The level leads and also gates, because it is what
 * decides whether the player and the clan enjoy the same battles; the language
 * weighs least, since the boards are already filtered by it when the reader
 * asks.
 */
export const FIT_WEIGHT_LEVEL = 0.55;
export const FIT_WEIGHT_ACTIVITY = 0.3;
export const FIT_WEIGHT_LANGUAGE = 0.15;

/**
 * An axis one side has no figure for: neither a match nor a mismatch. A
 * clanless account that was never in a clan has no language we can infer, and
 * an account we did not snapshot inside the last thirty days has no rhythm, and
 * treating either as a zero would sink every such player.
 */
export const FIT_UNKNOWN = 0.5;

/** One pairing's score, every axis 0..1 and the total 0..100. */
export type RecruitmentFit = {
  score: number;
  level: number;
  activity: number;
  language: number;
};

/** Where a score sits, for the colour and the one-word verdict beside it. */
export enum FitBand {
  Great = "great",
  Good = "good",
  Fair = "fair",
  Poor = "poor",
}

export function fitBand(score: number): FitBand {
  if (score >= 80) return FitBand.Great;
  if (score >= 60) return FitBand.Good;
  if (score >= 40) return FitBand.Fair;
  return FitBand.Poor;
}

/** The API's ceiling on the days-without-a-clan bounds. */
export const CLANLESS_MAX_DAYS_WITHOUT_CLAN = 36500;

/**
 * A bound on how long a clanless player has been without a clan, in whole days
 * since they left their last one (a player never in a clan counts as without
 * one for ever). Applied by the server before it keeps the list's first rows,
 * since the same bound over those rows alone saw 4 of the 133 players who had
 * left a clan in the last three days on EU.
 */
export type DaysWithoutClan = { min: number | null; max: number | null };
