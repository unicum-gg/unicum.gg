import { Region, REGIONS, type ServedRegion } from "@unicum.gg/wargaming";

/**
 * What a region is able to serve, section by section.
 *
 * Being served used to be one boolean: a region was in `REGIONS` or it was
 * not, and that single list decided BOTH which `/{region}/...` URLs resolve
 * AND which regions every cron loops over. That holds only while every region
 * is fed the same way, which stopped being true the moment RU and CN came up:
 * both are reachable through the game portal with no `application_id`, so
 * their clans, players and tournaments are readable, while the documented API
 * that `wgn/servers/info` lives on is not. A region there is neither off nor
 * fully on, and expressing that as one flag means either serving pages with no
 * data behind them or serving nothing at all.
 *
 * So a region declares what it can do, and each page and each cron asks for
 * the one capability it needs rather than assuming that served means complete.
 */
export enum RegionCapability {
  /**
   * Tanks, maps, crew skills, equipment and field modifications: everything
   * derived from the game client through the wot-src mirror. It needs no key
   * and no account, which is why it is the capability a new region opens with.
   */
  Encyclopedia = "encyclopedia",
  /** Player profiles, snapshots, leaderboards, distributions and ratings. */
  Players = "players",
  /** Clan pages, membership, clan leaderboards and Global Map history. */
  Clans = "clans",
  /**
   * Strongholds and Advances, which ride a host of their own (`wgsh-*`) and
   * can therefore be absent on a region whose clans we otherwise read.
   */
  Stronghold = "stronghold",
  /**
   * Cluster population: the live counter and the whole `/servers` history.
   * The narrowest of them all, since `wgn/servers/info` has no portal
   * equivalent, so a region without a key cannot have it at any price.
   */
  Servers = "servers",
  /** The tournament system mirrored from `tmsis`. */
  Tournaments = "tournaments",
  /** Onslaught standings, captures and crests. */
  Onslaught = "onslaught",
  /**
   * Signing in with the realm's own account system. Its own capability rather
   * than a consequence of serving players, because the identity provider is
   * not Wargaming everywhere: RU accounts live at Lesta and CN accounts at
   * 360, so a realm whose profiles we read is not necessarily one we can log
   * anybody into.
   */
  Login = "login",
}

const EVERYTHING = Object.freeze(
  Object.values(RegionCapability),
) as readonly RegionCapability[];

/**
 * What each realm serves today.
 *
 * Keyed on `Region` rather than on `ServedRegion` so a realm can declare its
 * capabilities BEFORE it is served, which is what lets a region be brought up
 * one section at a time instead of in one commit. The record being total is
 * the guard that matters: adding a member to `Region` fails to compile until
 * it says what it serves, so a new realm can never arrive silently claiming
 * everything.
 *
 * Nothing is derived from the environment, deliberately. A stray variable must
 * not be able to switch a region on, and a capability that is absent here is
 * absent everywhere, whatever a key or a table might make possible.
 */
export const REGION_CAPABILITIES: Record<Region, readonly RegionCapability[]> =
  {
    [Region.EU]: EVERYTHING,
    [Region.NA]: EVERYTHING,
    [Region.ASIA]: EVERYTHING,
    // China serves the encyclopedia and nothing else yet. It needs no key and
    // no account: the catalogue, the specs, the 3D, the maps, the crew and the
    // equipment are all read from the game client through the wot-src mirror,
    // and the Chinese client declares the same vehicles as the EU one, checked
    // nation by nation. Every other section waits on the data behind it, and
    // `Servers` cannot be added at any price, since `wgn/servers/info` has no
    // portal equivalent.
    [Region.CN]: [RegionCapability.Encyclopedia],
    // Russia serves nothing: it is not in `REGIONS` either, for the two
    // blockers spelled out there.
    [Region.RU]: [],
  };

/**
 * Whether `region` serves `capability`.
 *
 * Both halves are checked: a capability declared by a realm that is not in
 * `REGIONS` counts for nothing, so the two lists cannot drift into serving a
 * section of a region that does not exist as a URL.
 */
export function regionHas(
  region: Region,
  capability: RegionCapability,
): boolean {
  return (
    (REGIONS as readonly Region[]).includes(region) &&
    REGION_CAPABILITIES[region].includes(capability)
  );
}

/**
 * The served regions offering `capability`, in `REGIONS` order.
 *
 * This is what a cron loops over instead of `REGIONS`: a job that walks every
 * region is really a job that walks every region holding the data it works on,
 * and the two were the same list only while every region held everything.
 */
export function regionsWith(capability: RegionCapability): ServedRegion[] {
  return REGIONS.filter((region) =>
    REGION_CAPABILITIES[region].includes(capability),
  );
}

/**
 * Whether the region serves anything at all beyond resolving as a URL.
 *
 * A region with no capability left is a region whose every page would be
 * empty, which is worth catching at the edge rather than three panels deep.
 */
export function regionServesAnything(region: Region): boolean {
  return REGION_CAPABILITIES[region].length > 0;
}
