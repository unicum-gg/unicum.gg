import { Region } from "@unicum.gg/wargaming";

/**
 * The competitive rating: a skill estimate per PLAYER, learned from the
 * tournament matches we mirror. Wargaming publishes results by team only, and a
 * team is whatever name its captain typed, re-formed every season, so rating
 * teams would rate names. The rosters carry account ids, so every match is a
 * result for the people in it.
 *
 * The model is Weng-Lin's Bayesian approximation (the one OpenSkill ships),
 * Bradley-Terry with full pairing, reduced to two teams per match. Every player
 * holds a mean `mu` and a variance `s2`; a team is the sum of its players; a
 * result moves each player in proportion to the share of the team's
 * uncertainty they carry. Measured on the EU 7v7 Onslaught archive, predicting
 * each match from the ratings before it, over the year from 2025-07-01: 77.5%
 * of matches called right against 75.0% for the players' past win rate, and
 * 80.5% against 76.8% on NA.
 *
 * Two departures from the textbook, both forced by the data:
 *
 * - **A roster is not a lineup.** A 7v7 roster routinely carries nine or ten
 *   names and nothing says which seven took the field, so each player stands for
 *   `min(1, seats / roster)` of a seat (`seatWeight`).
 * - **The variance stays wide, and that is the honest reading.** Because of the
 *   weight above, a single result says little about any one player and `s2`
 *   barely shrinks: about 8 points of `mu` after 266 matches against a prior of
 *   8.33. Forcing it down (scaling the shrink by up to 7) was measured and
 *   rejected: the calls stayed level and the probabilities got worse (log loss
 *   0.495 to 0.52-0.55, the 90% favourites winning 88% instead of 95%). So the
 *   site never prints a range built from it: a band of +/-3 sigma would read
 *   "2,530 to 4,498". How much to trust a rating is said by the match count
 *   instead (`ratingReliability`).
 *
 * Pure and dependency-free, so the nightly pass and any future reader (a
 * pre-tournament preview) compute it one way.
 */

export const RATING_MU = 25;
export const RATING_SIGMA = RATING_MU / 3;
const BETA = RATING_MU / 6;
const TAU = RATING_MU / 300;
const KAPPA = 1e-4;
const PRIOR_VAR = RATING_SIGMA * RATING_SIGMA;
/** Variance a player regains per idle day, back to the prior after two years. */
const DAILY_VAR = PRIOR_VAR / 730;
const DAY_MS = 86_400_000;

/** Seats a 7v7 team fields, whatever the roster holds. */
export const COMPETITIVE_SEATS = 7;

/** Matches before a player is ranked, and before their peak counts. */
export const COMPETITIVE_MIN_MATCHES = 10;
/** A player is ranked while their last match is this recent. */
export const COMPETITIVE_ACTIVE_DAYS = 180;
/** A clan is ranked on this many of its best active players, and needs them. */
export const COMPETITIVE_CLAN_LINEUP = 7;

/** The tournament formats a rating is kept for. Only one so far. */
export enum CompetitiveFormat {
  /** 7v7 Onslaught (`comp7`), tiers X and XI together. */
  Onslaught = "onslaught",
}

export type PlayerSkill = {
  mu: number;
  s2: number;
  /** Matches played, and won. */
  matches: number;
  wins: number;
  /** Epoch ms of the last match, which the idle variance is measured from. */
  lastAt: number;
  /** Best conservative estimate once ranked, `-Infinity` before. */
  peak: number;
};

export function newSkill(at: number): PlayerSkill {
  return { mu: RATING_MU, s2: PRIOR_VAR, matches: 0, wins: 0, lastAt: at, peak: -Infinity };
}

/** Widen a player's variance for the days they did not play, up to the prior. */
export function decaySkill(skill: Pick<PlayerSkill, "s2" | "lastAt">, at: number): void {
  if (at <= skill.lastAt) return;
  skill.s2 = Math.min(PRIOR_VAR, skill.s2 + DAILY_VAR * ((at - skill.lastAt) / DAY_MS));
}

/** The conservative estimate: three deviations under the mean. */
export function skillOrdinal(skill: Pick<PlayerSkill, "mu" | "s2">): number {
  return skill.mu - 3 * Math.sqrt(skill.s2);
}

/**
 * The number the site prints, on a scale with 1000 at the prior's ordinal
 * floor and 40 points per unit of `mu`. A new player sits near 1000 and the
 * best of EU in the 2,000s.
 */
export function displayRating(ordinal: number): number {
  return Math.round(ordinal * 40 + 1000);
}

/** The share of a seat each player of a roster stands for. */
export function seatWeight(rosterSize: number, seats: number = COMPETITIVE_SEATS): number {
  return rosterSize > 0 ? Math.min(1, seats / rosterSize) : 0;
}

/** A roster summed into one side: the seat-weighted mean and variance. */
export type TeamStrength = { mu: number; s2: number };

type Side = TeamStrength & { skills: PlayerSkill[]; w: number };

function side(skills: PlayerSkill[], seats: number): Side {
  const w = seatWeight(skills.length, seats);
  let mu = 0;
  let s2 = 0;
  for (const s of skills) {
    mu += w * s.mu;
    s2 += w * s.s2;
  }
  return { skills, w, mu, s2 };
}

/** The chance the first side beats the second, Bradley-Terry over the sum. */
function winChance(a: TeamStrength, b: TeamStrength): { p: number; c: number } {
  const c = Math.sqrt(a.s2 + b.s2 + 2 * BETA * BETA);
  return { p: 1 / (1 + Math.exp((b.mu - a.mu) / c)), c };
}

/**
 * A roster as the model would field it in a match about to be played: the same
 * sum `rateMatch` reads, including the dynamics term it adds before every
 * match, so a forecast and the figure the backtest scored are one number.
 */
export function teamStrength(
  players: Pick<PlayerSkill, "mu" | "s2">[],
  seats: number = COMPETITIVE_SEATS,
): TeamStrength {
  const w = seatWeight(players.length, seats);
  let mu = 0;
  let s2 = 0;
  for (const s of players) {
    mu += w * s.mu;
    s2 += w * (s.s2 + TAU * TAU);
  }
  return { mu, s2 };
}

/**
 * How much sharper a published forecast is than the chance the model updates
 * on. The model is under-confident: out of sample, frozen before each
 * tournament from 2025-07-01, EU favourites given 65% won 74% and those given
 * 75% won 83%. Fitted on the tournaments of the year before (2024-07 to
 * 2025-06) the best factor was 1.5 on EU and 1.85 on NA; 1.3 is the most
 * conservative value that improved BOTH servers on the year after (log loss
 * 0.468 to 0.459 on EU, 0.467 to 0.462 on NA, Brier better on both), where
 * NA's own 1.85 made NA worse. It stretches the chance, never flips it, so the
 * favourite and the share of matches called right are untouched. The update
 * itself (`rateMatch`) keeps the raw chance: sharpening what the model learns
 * from was not measured and is not what is being corrected here.
 */
export const FORECAST_SHARPNESS = 1.3;

/** The chance the first side wins, as a forecast publishes it. */
export function winProbability(first: TeamStrength, second: TeamStrength): number {
  const { p } = winChance(first, second);
  return 1 / (1 + Math.exp(-FORECAST_SHARPNESS * Math.log(p / (1 - p))));
}

/**
 * Settle one match between two rosters, in place. Returns the chance the first
 * roster was given beforehand, which is what a backtest scores and a preview
 * would print. Both rosters must already be decayed to the match's instant.
 */
export function rateMatch(
  first: PlayerSkill[],
  second: PlayerSkill[],
  firstWon: boolean,
  seats: number = COMPETITIVE_SEATS,
): number {
  for (const s of first) s.s2 += TAU * TAU;
  for (const s of second) s.s2 += TAU * TAU;
  const a = side(first, seats);
  const b = side(second, seats);
  const { p: pA, c } = winChance(a, b);
  update(a, pA, firstWon, c);
  update(b, 1 - pA, !firstWon, c);
  return pA;
}

function update(team: Side, p: number, won: boolean, c: number): void {
  if (team.s2 <= 0) return;
  const omega = (team.s2 / c) * ((won ? 1 : 0) - p);
  const gamma = Math.sqrt(team.s2) / c;
  const delta = ((gamma * team.s2) / (c * c)) * p * (1 - p);
  for (const s of team.skills) {
    const share = (team.w * s.s2) / team.s2;
    s.mu += share * omega;
    s.s2 *= Math.max(1 - share * delta, KAPPA);
  }
}

/** Record a played match on a player, after `rateMatch`. */
export function recordMatch(skill: PlayerSkill, won: boolean, at: number): void {
  skill.matches += 1;
  if (won) skill.wins += 1;
  skill.lastAt = at;
  if (skill.matches >= COMPETITIVE_MIN_MATCHES) {
    skill.peak = Math.max(skill.peak, skillOrdinal(skill));
  }
}

/** How far a rating can be trusted, read from the matches behind it. */
export enum RatingReliability {
  Low = 1,
  Medium = 2,
  High = 3,
}

export function ratingReliability(matches: number): RatingReliability {
  if (matches >= 100) return RatingReliability.High;
  if (matches >= 30) return RatingReliability.Medium;
  return RatingReliability.Low;
}

/**
 * The servers a rating is published for. Asia is left out on its record: its
 * 7v7 Onslaught archive is too thin to rank anybody honestly, so its page says
 * so rather than printing a board of a few dozen players.
 */
export const COMPETITIVE_RATING_REGIONS: readonly Region[] = [Region.EU, Region.NA];

export function hasCompetitiveRating(region: Region): boolean {
  return COMPETITIVE_RATING_REGIONS.includes(region);
}
