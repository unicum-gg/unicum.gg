/**
 * How many tanks an account has played, by tier.
 *
 * Pure, and the one fold both writers run: the snapshot path, from the
 * `tanks/stats` list it just fetched, and the backfill, from the tank ids it
 * reads out of the stored snapshots. Two definitions of "a tank counts" would
 * be a board that answers differently depending on which of them last wrote
 * a row.
 */

export type PlayerTankCounts = {
  /**
   * Tanks played at each tier, index `i` holding tier `i + 1`.
   *
   * Trailing zeroes are trimmed, so the array is as long as the highest tier
   * the player has driven and a tier Wargaming adds simply makes it longer.
   * Read it with `tankCountAtTier`, never by index.
   */
  byTier: number[];
  total: number;
};

/** One tank as the fold needs it. */
export type PlayedTank = { tankId: number; battles: number };

/**
 * Fold an account's tanks into the stored shape.
 *
 * A tank counts once it holds a battle, which is the rule `*_tank_snapshots`
 * is written by, so the board and the profile's tanks table describe the
 * same set. A tank listed twice counts once, since the backfill reads it off
 * a table holding one row per snapshot.
 *
 * `tierOf` answers null for a tank the catalogue does not place, which is
 * left out of the total as well as the tiers: a total that disagreed with the
 * sum of the columns under it would make the per-tier split, the board's whole
 * subject, unreadable. That is a tank the encyclopedia has not published yet,
 * or one Wargaming has removed from it.
 */
export function buildPlayerTankCounts(
  tanks: Iterable<PlayedTank>,
  tierOf: (tankId: number) => number | null,
): PlayerTankCounts {
  const counts: PlayerTankCounts = { byTier: [], total: 0 };
  const seen = new Set<number>();
  for (const { tankId, battles } of tanks) {
    if (!(battles > 0) || seen.has(tankId)) continue;
    const tier = tierOf(tankId);
    if (tier == null || !Number.isInteger(tier) || tier < 1) continue;
    seen.add(tankId);
    counts.total += 1;
    while (counts.byTier.length < tier) counts.byTier.push(0);
    counts.byTier[tier - 1] += 1;
  }
  return counts;
}

/**
 * One tier out of a stored tally. Out of range answers 0: a tier nobody has
 * driven and a tier past the end of the array are the same answer.
 */
export function tankCountAtTier(byTier: number[], tier: number): number {
  if (!Number.isInteger(tier) || tier < 1) return 0;
  return byTier[tier - 1] ?? 0;
}
