import {
  mergeCountedFacets,
  mergeRankedBattlePages,
  type BattleCatalogSort,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import {
  catalogBattles,
  catalogFacets,
  catalogVersions,
  countCatalogBattles,
  newestFirst,
  type CatalogBattle,
} from "./catalog";
import type {
  BattleFacet,
  PlayerBattleFacets,
  PlayerBattleFilter,
} from "./filters";

/**
 * The replay catalogue read across every realm at once.
 *
 * A replay is not a player or a clan. A rating only compares within its own
 * realm, so a leaderboard that pooled them would be ranking four different
 * things; a map, a vehicle and a damage figure mean exactly the same on every
 * server, so a catalogue of recordings has no reason to be cut four ways. It
 * had been anyway, and the cut was most of what was wrong with it: measured
 * 2026-12-31, Europe held 3,777 recordings, North America 1,679, Asia 66 and
 * China none, so the section was one catalogue and three pages that looked
 * broken.
 *
 * Merged HERE rather than in SQL, because the rows live in per-realm tables
 * and the catalogue's own query is already a join of three of them plus a
 * conditional lateral. A union of four copies of it would be four times the
 * query to maintain and read; four calls and one merge is the same answer. The
 * arithmetic that makes it exact rather than approximate is in
 * `mergeRankedBattlePages`: each realm is asked for `offset + limit` rows, so
 * the page cannot be short.
 *
 * What it costs is four queries where there was one, each on its own realm's
 * indexes, and the realms are read in parallel.
 */
export async function catalogBattlesPooled(
  regions: readonly Region[],
  filter: PlayerBattleFilter,
  sort: BattleCatalogSort,
  limit: number,
  offset: number,
): Promise<CatalogBattle[]> {
  const pages = await Promise.all(
    // `offset + limit` from each, never `limit`: see `mergeRankedBattlePages`.
    regions.map((region) =>
      catalogBattles(region, filter, sort, offset + limit, 0),
    ),
  );
  return mergeRankedBattlePages(pages, limit, offset);
}

/**
 * How many recordings each realm holds under a filter.
 *
 * Published as well as summed, because it is what the server chips are drawn
 * from: a reader looking at a pooled list cannot otherwise tell that Asia has
 * 58 recordings against Europe's 1,896, and a chip with no count invites a
 * click onto an empty list. Counted under the OTHER filters but never under
 * the server one, for the reason the facet options are: picking Europe must
 * not make the other three read as empty.
 */
export async function countCatalogBattlesByRegion(
  regions: readonly Region[],
  filter: PlayerBattleFilter,
): Promise<{ region: Region; count: number }[]> {
  const counts = await Promise.all(
    regions.map((region) => countCatalogBattles(region, filter)),
  );
  return regions.map((region, at) => ({ region, count: counts[at]! }));
}

/** How many recordings the pooled catalogue holds under a filter. The realms
 * hold disjoint sets, an account belonging to one realm, so the counts add. */
export async function countCatalogBattlesPooled(
  regions: readonly Region[],
  filter: PlayerBattleFilter,
): Promise<number> {
  const counts = await Promise.all(
    regions.map((region) => countCatalogBattles(region, filter)),
  );
  return counts.reduce((total, n) => total + n, 0);
}

/** The filter bar's options over every realm, each value counted once. */
export async function catalogFacetsPooled(
  regions: readonly Region[],
): Promise<PlayerBattleFacets> {
  const all = await Promise.all(regions.map((region) => catalogFacets(region)));
  return {
    modes: mergeCountedFacets(all.map((f) => f.modes), (mode) => mode),
    maps: mergeCountedFacets(all.map((f) => f.maps), (map) => map),
    results: mergeCountedFacets(all.map((f) => f.results), (result) => result),
    // Keyed on the vehicle id: the game names a tank identically on every
    // realm, so the four catalogues' entries are one chip.
    tanks: mergeCountedFacets(all.map((f) => f.tanks), (tank) => tank.id),
  };
}

/**
 * The game updates the pooled catalogue holds recordings from, newest first.
 *
 * Ordered by version rather than by count, like the per-realm list it merges:
 * this is what resolves `version=latest`, and the newest update is the newest
 * one ANY realm has a recording of. Sorting it by count would answer with the
 * most played update instead.
 */
export async function catalogVersionsPooled(
  regions: readonly Region[],
  filter: PlayerBattleFilter = {},
): Promise<BattleFacet<string>[]> {
  const all = await Promise.all(
    regions.map((region) => catalogVersions(region, filter)),
  );
  return mergeCountedFacets(all, (version) => version).sort((a, b) =>
    newestFirst(a.value, b.value),
  );
}
