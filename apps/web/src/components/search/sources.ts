import { RegionCapability, regionHas } from "@unicum.gg/shared";
import { REGIONS, type ServedRegion } from "@unicum.gg/wargaming";

export enum SearchType {
  All = "all",
  Players = "players",
  Clans = "clans",
  Tanks = "tanks",
  Maps = "maps",
  Glossary = "glossary",
}

export const SEARCH_TYPES: SearchType[] = [
  SearchType.All,
  SearchType.Players,
  SearchType.Clans,
  SearchType.Tanks,
  SearchType.Maps,
  SearchType.Glossary,
];

/**
 * What a region must serve for each kind of search to have an answer.
 *
 * `All` and `Glossary` are deliberately absent rather than mapped to null: the
 * glossary is one tree read by language and has no region at all, and `All` is
 * whatever of the others the region happens to serve, so neither is a lookup
 * that could come back empty-handed.
 */
const SEARCH_TYPE_CAPABILITY: Partial<Record<SearchType, RegionCapability>> = {
  [SearchType.Players]: RegionCapability.Players,
  [SearchType.Clans]: RegionCapability.Clans,
  [SearchType.Tanks]: RegionCapability.Encyclopedia,
  [SearchType.Maps]: RegionCapability.Encyclopedia,
};

/** Whether this region can answer this kind of search at all. */
export function regionAnswers(region: ServedRegion, type: SearchType): boolean {
  const capability = SEARCH_TYPE_CAPABILITY[type];
  return capability === undefined || regionHas(region, capability);
}

/**
 * The regions the dialog may be switched to.
 *
 * Every region serving at least ONE searchable source, rather than the ones
 * serving players. The same bar governs the vehicle and map searches, which
 * China answers, and the dialog takes its region from the URL before the
 * cookie precisely because the reader is browsing it right now, so a reader on
 * `/cn/tanks` would otherwise sit on a value the control cannot show: three
 * chips, none of them active, while two of the four streams 404 on every
 * keystroke.
 */
export const SEARCHABLE_REGIONS: ServedRegion[] = REGIONS.filter((region) =>
  Object.values(SEARCH_TYPE_CAPABILITY).some((capability) =>
    regionHas(region, capability),
  ),
);

/**
 * The kinds this region can be asked for.
 *
 * Offering the others and letting them come back empty would be the same
 * promise the section links stopped making: a region that serves no player
 * must not advertise a player search that can only ever answer nothing.
 */
export function searchTypesFor(region: ServedRegion): SearchType[] {
  return SEARCH_TYPES.filter((type) => regionAnswers(region, type));
}
