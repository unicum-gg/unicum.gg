/** One realm's line in the mod usage panel. */
export type ModRegionUsage = {
  region: string;
  users: number;
  battles: number;
  activeMonth: number;
};

/**
 * The realms worth listing in the mod usage panel.
 *
 * A realm holding no mod battle is left out, because a row of zeros says
 * nothing true: the panel is read as "where the mod is used", and a line of
 * dashes there answers a question nobody asked while taking a row from the
 * ones that do.
 *
 * Judged on what the realm HOLDS, which is the correction worth keeping. It
 * used to be judged on whether the realm carried the battles section at all,
 * and those two stopped being the same question on 2026-12-31: China carries
 * the section so its own readers can upload a replay by hand, and still runs
 * no mod, since its players cannot link one. A realm that serves battles and
 * has no mod behind them is exactly the case the capability could not see.
 *
 * The sums beside this list are unaffected either way, a realm of zeros adding
 * nothing to them, which is why only the per-realm rows are cut.
 */
export function publishedModRegions<T extends ModRegionUsage>(
  regions: readonly T[],
): T[] {
  return regions.filter((region) => region.battles > 0);
}
