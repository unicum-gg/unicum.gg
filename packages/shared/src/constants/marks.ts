/**
 * Which column a Marks of Excellence board is ranked by: the total across every
 * tier, or one tier of it.
 *
 * Not an enum, which is the convention everywhere else on this project, and the
 * reason is the same one that keeps the API's `language` parameter open: the
 * set is not ours to publish. It is one value plus one per tier the game has,
 * and Wargaming adds a tier when it feels like it (XI arrived with the skill
 * trees). Writing the members out would be a copy of the tier list that goes
 * stale silently, since a board ranked by a tier the enum has never heard of
 * simply falls back to the total and says nothing.
 *
 * So a sort is parsed rather than looked up, and WHICH tiers a board actually
 * draws comes from the rows themselves (the endpoint answers with the tiers
 * that have a holder), exactly as the vehicle catalogue derives its tier chips
 * from the vehicles rather than from a constant.
 */
export const MARKS_SORT_TOTAL = "total";

/** The ranking column for one tier, as it travels on the wire. */
export function marksSortForTier(tier: number): string {
  return `tier-${tier}`;
}

/**
 * The tier a sort names, or null for the total.
 *
 * Answers `undefined` for anything that is neither, so a caller can tell "rank
 * by the whole garage" from "I do not understand this" and fall back rather
 * than silently ranking by something else.
 */
export function parseMarksSort(value: string): number | null | undefined {
  if (value === MARKS_SORT_TOTAL) return null;
  const match = /^tier-(\d{1,2})$/.exec(value);
  if (!match) return undefined;
  const tier = Number(match[1]);
  return tier >= 1 ? tier : undefined;
}

export function isMarksSort(value: string): boolean {
  return parseMarksSort(value) !== undefined;
}

export const DEFAULT_MARKS_SORT = MARKS_SORT_TOTAL;

/**
 * The lowest tier a gun can carry a Mark of Excellence on.
 *
 * Wargaming awards them from tier V up, so a mark below it did not happen and
 * is a value we should never have stored. It is enforced rather than assumed
 * because the WoT portal hands its vehicle rows over POSITIONALLY and its
 * column order moves between responses, which is how battle counts once ended
 * up stored as marks. The existing guard only rejects a value outside 0 to 3,
 * so a vehicle with one, two or three battles sails straight through it with
 * its battle count sitting in the marks column.
 *
 * Measured on EU over 2,000 accounts: of 101 "marked" guns below tier V, 86
 * carried a mark exactly equal to their battle count and 93 had three battles
 * or fewer, while not one had more than ten. Tier V, by contrast, had 3,335 of
 * its 3,360 marked guns over ten battles. The floor is the game's rule and the
 * data agrees with it to the row.
 */
export const MIN_MARKS_TIER = 5;

/**
 * Battles an account needs before it is ranked here.
 *
 * Not a quality bar: the marks are the quality bar, and a three-mark gun is
 * already proof of the only thing this board claims. It exists because the
 * portal's garage reading is per account rather than per gun, so a brand new
 * account that bought a tier II and marked it in forty battles would otherwise
 * sit on the same board as a decade of play. Deliberately far below the
 * leaderboards' own floors (10,000 for the by-language board, 20,000 overall),
 * since those rank a career average and this ranks a count of achievements.
 */
export const MARKS_MIN_BATTLES = 1000;

/**
 * The first instant a stored Marks of Excellence reading can be believed.
 *
 * Marks tracking shipped on 2026-07-11 at 00:55 UTC reading the portal's
 * vehicle rows by POSITION, and their column order moves between responses,
 * so a vehicle's battle count was often stored as its marks. `ca2804e2b`
 * resolved the columns by name at 13:17 UTC the same day; this leaves the rest
 * of the day as margin for the deploy. The 2026-08-03 cleanup only nulled
 * values outside 0 to 3, so the ones a vehicle with one, two or three battles
 * produced survived, and `carryForwardMarks` copied them onto every later
 * snapshot until a real reading replaced them. That is how a BZ-72-1 player
 * with no three-mark gun at all topped the vehicle's list at three battles.
 *
 * The same window also holds real marks dated wrongly: the pass that wrote
 * them patched old snapshots, so a mark read in July sat on a June row with
 * fewer battles. Measured on 20,000 EU three-mark holders: 203 of the 14,817
 * dated by a snapshot from before this instant had it at thirty battles or
 * fewer, against 1 of the 4,548 first read after August. So a snapshot taken
 * before it never DATES a mark, rather than anything being filtered by a
 * battle count, nor vouches for one: about 70% of the three-mark guns those
 * rows carry belong to vehicles unplayed since July, mostly real, but the
 * portal answered 0 for four of the five fastest BZ-72-1 "holders" among them.
 * Whether a mark is held is therefore asked of the public API instead
 * (`backfillMarkHolders`), and these rows only bound when it landed.
 */
export const MARKS_RELIABLE_SINCE = "2026-07-12T00:00:00Z";

/**
 * The damage rating (the game's own percentage) at which each mark is awarded:
 * the first at 65, the second at 85, the third at 95, the percentiles of the
 * vehicle's combined damage Wargaming judges a gun against.
 */
export const MARK_PERCENT_THRESHOLDS: Record<1 | 2 | 3, number> = {
  1: 65,
  2: 85,
  3: 95,
};

/** How many marks a damage rating is worth, 0 to 3. */
export function marksForPercent(percent: number): 0 | 1 | 2 | 3 {
  if (percent >= MARK_PERCENT_THRESHOLDS[3]) return 3;
  if (percent >= MARK_PERCENT_THRESHOLDS[2]) return 2;
  if (percent >= MARK_PERCENT_THRESHOLDS[1]) return 1;
  return 0;
}
