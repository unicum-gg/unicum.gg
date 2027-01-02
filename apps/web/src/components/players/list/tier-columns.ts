/**
 * Which of a per-tier board's tier columns show at which width, shared by the
 * Marks of Excellence and tanks boards, whose tables are the same shape: rank,
 * player, a total, one column per tier, the rating.
 *
 * **A phone shows none of them but the one the board is sorted by.** Every
 * column but the player's has a fixed width, and on a 390px screen the total,
 * three tiers and the rating came to 424px on their own, so the player column
 * was squeezed to nothing: the board listed medals and counts beside no name
 * at all (measured on `/players/marks`, 2027-01-02). The name is what the row
 * is about, and the total is what it is ranked on, so those are what a phone
 * keeps.
 *
 * From `sm` up the top tiers come back, and every tier from `xl`. The column
 * the reader sorted by is always shown, or a phone would be ranked on a
 * figure it cannot see.
 *
 * The tiers arrive ascending, so the last entries are the top tiers whatever
 * the game decides they are.
 */
export const TOP_TIERS_FROM_SM = 3;

export function tierColumnClass(
  tierCount: number,
  index: number,
  sorted: boolean,
): string {
  if (sorted) return "";
  return index >= tierCount - TOP_TIERS_FROM_SM
    ? "hidden sm:table-cell"
    : "hidden xl:table-cell";
}
