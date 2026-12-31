import { RegionCapability } from "./capabilities";

/**
 * Which capability a section of the site needs, by URL prefix.
 *
 * Longest prefix first, because a section can sit inside another one and mean
 * something else: `/clans/stronghold` reads a host the rest of `/clans` does
 * not, and `/players/onslaught` is a mode board rather than a profile, so each
 * can be absent on a region serving everything around it.
 *
 * It is keyed on the route pattern rather than on a page module, so the two
 * readers that must agree, the sitemap (which crosses patterns with regions)
 * and the proxy (which decides whether a URL resolves at all), read the same
 * table instead of each carrying its own idea of what a section needs.
 */
const SECTION_CAPABILITIES: readonly (readonly [string, RegionCapability])[] = [
  ["/clans/stronghold", RegionCapability.Stronghold],
  // Onslaught has a board on each side, and BOTH belong to the mode rather
  // than to the section they sit under. Only the players' one was listed, so
  // `/clans/onslaught` fell through to `/clans` and answered 200 on a realm
  // that serves no Onslaught at all: the longest-prefix match is only as good
  // as the prefixes it is given.
  ["/clans/onslaught", RegionCapability.Onslaught],
  ["/players/onslaught", RegionCapability.Onslaught],
  ["/clans/maneuvers", RegionCapability.Maneuvers],
  ["/players/maneuvers", RegionCapability.Maneuvers],
  ["/battles", RegionCapability.Battles],
  ["/clans", RegionCapability.Clans],
  ["/players", RegionCapability.Players],
  ["/coverage", RegionCapability.Players],
  // The PAGE needs `Players`, not `Servers`, and the difference is most of
  // what is on it: the cluster population is one block at the top, while the
  // win-rate and rating histograms, the activity series and the win-rate grid
  // are all built from our own player tables. A realm without
  // `wgn/servers/info` still has all of those, so gating the page on the
  // counter would withhold four panels to hide one. The counter's own blocks
  // are gated inside the page instead.
  ["/servers", RegionCapability.Players],
  // The API spells the population endpoints in the singular
  // (`/{region}/server/stats`, `/server/online/sse`), and those really are
  // the counter, so they keep `Servers`.
  ["/server", RegionCapability.Servers],
  ["/search", RegionCapability.Players],
  ["/videos", RegionCapability.Encyclopedia],
  ["/ratings", RegionCapability.Encyclopedia],
  ["/tournaments", RegionCapability.Tournaments],
  ["/tanks", RegionCapability.Encyclopedia],
  ["/maps", RegionCapability.Encyclopedia],
];

/**
 * The region-less pages that are NOT Europe's shortcut.
 *
 * Every other page without a region in its path is the European view of a
 * section (`/players` is `/eu/players`, which 308s onto it), and the proxy
 * leans on that twice: it sends a reader who is not on Europe to their own
 * region's twin, and it resolves `/eu/<section>` back onto the bare path.
 *
 * The replay catalogue broke that, and it is the data rather than a whim. A
 * rating only compares within its own realm, so a board has to name one; a
 * map, a vehicle and a damage figure mean the same thing on every server, so
 * the recordings are read across all of them at once and `/battles` is that
 * list rather than Europe's. Left to the rule above, a reader on North America
 * was redirected off it to `/na/battles` and `/eu/battles` had no address of
 * its own at all.
 *
 * Declared rather than derived, because the filesystem cannot tell the two
 * apart: both are a page that exists without a region. Keep it short, and add
 * to it only for a section that genuinely pools realms.
 */
export const CROSS_REGION_PAGES: readonly string[] = ["/battles"];

/** Whether a region-less path is one of those, rather than Europe's view. */
export function isCrossRegionPage(pathname: string): boolean {
  return CROSS_REGION_PAGES.includes(pathname);
}

/**
 * The capability a regional route pattern needs, or null when it needs none.
 *
 * Null is the region's own landing page, which every region has by definition:
 * it is what a region IS, so gating it would make a region that serves one
 * section unreachable from anywhere but a deep link.
 */
export function capabilityForPath(pattern: string): RegionCapability | null {
  for (const [prefix, capability] of SECTION_CAPABILITIES) {
    if (pattern === prefix || pattern.startsWith(`${prefix}/`)) {
      return capability;
    }
  }
  return null;
}
