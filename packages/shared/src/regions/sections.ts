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
  ["/players/onslaught", RegionCapability.Onslaught],
  ["/clans", RegionCapability.Clans],
  ["/players", RegionCapability.Players],
  ["/coverage", RegionCapability.Players],
  ["/servers", RegionCapability.Servers],
  // The API spells this one in the singular (`/{region}/server/stats`,
  // `/server/online/sse`) while the page is `/servers`, so both are listed:
  // this table is matched against route patterns from either side.
  ["/server", RegionCapability.Servers],
  ["/search", RegionCapability.Players],
  ["/videos", RegionCapability.Encyclopedia],
  ["/ratings", RegionCapability.Encyclopedia],
  ["/tournaments", RegionCapability.Tournaments],
  ["/tanks", RegionCapability.Encyclopedia],
  ["/maps", RegionCapability.Encyclopedia],
];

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
