import {
  isMarksSort,
  MARKS_SORT_TOTAL,
  marksSortForTier,
  parseMarksSort,
} from "./marks";

/**
 * Which column the tanks board is ranked by: the total across every tier, or
 * one tier of it.
 *
 * The same wire format as the Marks of Excellence board (`total`, `tier-<n>`),
 * and deliberately the same functions rather than a copy: both boards rank a
 * per-tier tally whose tiers are Wargaming's to extend, so the sort is parsed
 * rather than enumerated for the reason `MARKS_SORT_TOTAL` gives, and a second
 * parser would be a second answer to "is `tier-12` a sort" waiting to disagree.
 */
export const TANKS_BOARD_SORT_TOTAL = MARKS_SORT_TOTAL;

/** The ranking column for one tier, as it travels on the wire. */
export const tanksBoardSortForTier = marksSortForTier;

/** The tier a sort names, null for the total, undefined for anything else. */
export const parseTanksBoardSort = parseMarksSort;

export const isTanksBoardSort = isMarksSort;

export const DEFAULT_TANKS_BOARD_SORT = TANKS_BOARD_SORT_TOTAL;

/**
 * Battles an account needs before it is ranked on the tanks board.
 *
 * The marks board's floor, for the same reason: the tally is the claim, and
 * the floor only keeps a fresh account that drove forty tier I tanks once each
 * off a board that otherwise measures years of play. It also bounds the
 * population the board's language counts and coverage are computed over to
 * the accounts that could ever reach its top.
 */
export const TANKS_BOARD_MIN_BATTLES = 1000;
