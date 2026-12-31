/** What the merge below needs of a catalogue row, and nothing more. */
export type RankedBattle = {
  /** The figure the row was ordered by, as a number whatever the order is. */
  sortRank: number;
  startedAt: Date;
  /** The battle's own id, the merge's last tie-break. */
  arenaUniqueId: string;
};

/**
 * One page of a catalogue pooled over several realms, merged from each realm's
 * own page.
 *
 * The replay catalogue is read across every realm at once, because a replay is
 * not like a player or a clan: a map, a vehicle and a damage figure mean the
 * same thing on every server, where a rating only compares within its own. The
 * rows live in per-realm tables though, so the order is rebuilt here rather
 * than in SQL.
 *
 * **Each realm must be asked for `offset + limit` rows, not `limit`.** That is
 * what makes this exact rather than approximate: the global rows from `offset`
 * to `offset + limit` cannot include a row that sat deeper than `offset +
 * limit` in its own realm, since everything above it in that realm is also
 * above it globally. Asked for `limit` alone, a realm holding the whole page
 * would run out and the page would be short.
 *
 * The id is the last tie-break and it is not decoration: two rows with the same
 * rank and the same second would otherwise be in whatever order the merge
 * happened to see them, so one could appear on two pages and another on none.
 */
export function mergeRankedBattlePages<T extends RankedBattle>(
  pages: readonly (readonly T[])[],
  limit: number,
  offset: number,
): T[] {
  return pages
    .flat()
    .sort(
      (a, b) =>
        b.sortRank - a.sortRank ||
        b.startedAt.getTime() - a.startedAt.getTime() ||
        a.arenaUniqueId.localeCompare(b.arenaUniqueId),
    )
    .slice(offset, offset + limit);
}

/** A facet value and how many battles carry it, as every catalogue facet is
 * shaped. Written structurally rather than imported, so this module stays free
 * of anything that reaches a database. */
export type CountedFacet<T> = { value: T; count: number };

/**
 * One realm's worth of facet options out of several realms'.
 *
 * Counts are SUMMED per value rather than the lists concatenated, since the
 * same map, mode or vehicle exists on every realm and a chip row offering
 * Himmelsdorf four times is not a filter. The value kept is the first one
 * seen, which matters for the vehicles alone: they carry a name, and the game
 * names a tank identically on every realm (measured over 1,638 USSR names:
 * nine differ and not one of the nine is a translation).
 *
 * Ordered by count, most battles first, which is the order each realm's own
 * list already uses and the only one a merged list can rebuild.
 */
export function mergeCountedFacets<T>(
  lists: readonly (readonly CountedFacet<T>[])[],
  keyOf: (value: T) => string | number,
): CountedFacet<T>[] {
  const merged = new Map<string | number, CountedFacet<T>>();
  for (const list of lists) {
    for (const facet of list) {
      const key = keyOf(facet.value);
      const held = merged.get(key);
      if (held) held.count += facet.count;
      else merged.set(key, { value: facet.value, count: facet.count });
    }
  }
  return [...merged.values()].sort((a, b) => b.count - a.count);
}

/**
 * How many recordings a pooled list holds, given each realm's own count and
 * the realm a reader narrowed to.
 *
 * Its own function because the two numbers it sits between are easy to swap
 * and nothing downstream would notice: the per-realm counts are deliberately
 * taken WITHOUT the realm filter, so that picking one does not make the other
 * chips read as empty, and summing them under a filter would put "3,187
 * battles" above a list of Asia's 58. The pager divides by this, so it would
 * also offer pages that do not exist.
 */
export function catalogTotalFor(
  byRegion: readonly { region: string; count: number }[],
  only?: string,
): number {
  return byRegion
    .filter((row) => only === undefined || row.region === only)
    .reduce((total, row) => total + row.count, 0);
}
