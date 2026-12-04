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
 * The level is read against a target above the clan rather than at it, because
 * a recruiter wants players a little stronger than the members they have, and
 * it falls twice as fast below that target as above it: a player 10% short of
 * it (ln 1.1 = 0.095) scores 0.82, one 10% past it 0.95, one 30% short 0.06.
 * The rhythm is far looser and symmetric, because a player who plays half as
 * much as a clan still plays with it, where a player half as good does not.
 */
export const FIT_LEVEL_TARGET = 1.1;
export const FIT_LEVEL_SPREAD_BELOW = 0.15;
export const FIT_LEVEL_SPREAD_ABOVE = 0.3;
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

/**
 * How a clan takes new members, as the clan portal publishes it
 * (`recruiting_policy` on `claninfo`). Read off the portal's own clan page,
 * which is the only definition there is: `closed` greys the button out and
 * says the clan is joined by invitation only, `restricted` sends an
 * application its officers decide on, and `open` checks the application
 * against the clan's requirements, letting a player who meets them in.
 */
export enum ClanRecruitingPolicy {
  Open = "open",
  Restricted = "restricted",
  Closed = "closed",
}

const RECRUITING_POLICIES = Object.values(ClanRecruitingPolicy) as string[];

/** A portal value we know, or null for anything else (a policy Wargaming adds
 * later is not one we can describe). */
export function parseRecruitingPolicy(
  value: unknown,
): ClanRecruitingPolicy | null {
  return typeof value === "string" && RECRUITING_POLICIES.includes(value)
    ? (value as ClanRecruitingPolicy)
    : null;
}

/**
 * What a clan says it takes. The two minimums are null where the clan asks
 * for nothing: the portal sends 0 for that, and a zero read as a requirement
 * would tell every reader they meet a bar nobody set.
 */
export type ClanRecruiting = {
  policy: ClanRecruitingPolicy;
  /** A fraction, like every other win rate on the site (the portal sends a
   * percentage). */
  minWinrate: number | null;
  minBattles: number | null;
};

/** Whether a player clears a clan's published minimums, or null when we hold
 * no figure to compare one of them against. */
export function meetsRecruiting(
  recruiting: Pick<ClanRecruiting, "minWinrate" | "minBattles">,
  player: { winrate: number | null; battles: number | null },
): boolean | null {
  const checks: (boolean | null)[] = [];
  if (recruiting.minWinrate !== null) {
    checks.push(
      player.winrate === null ? null : player.winrate >= recruiting.minWinrate,
    );
  }
  if (recruiting.minBattles !== null) {
    checks.push(
      player.battles === null ? null : player.battles >= recruiting.minBattles,
    );
  }
  if (checks.includes(false)) return false;
  if (checks.includes(null)) return null;
  return true;
}
