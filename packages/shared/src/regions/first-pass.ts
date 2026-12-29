import { Region, REGIONS } from "@unicum.gg/wargaming";

/**
 * Whether a realm's player base is still on its FIRST PASS, which is a
 * different question from what the realm serves.
 *
 * `RegionCapability` answers "is this section readable here", and by the time
 * China came up that was no longer enough: the realm serves players, clans and
 * leaderboards, every page resolves, and 4% of its accounts hold a career
 * record against 96% on Europe. A section that resolves over a population we
 * have barely read is not a missing section, it is a present one whose figures
 * are thinner than the reader has any way of knowing.
 *
 * So the realm says so on the page rather than letting a reader infer it from
 * empty columns, which is the same rule the coverage page and the activity
 * panel already follow: publish what was measured and name what was not.
 *
 * Deliberately NOT a member of `RegionCapability`, and the reason is its
 * polarity. `EVERYTHING` is `Object.values(RegionCapability)`, so the three
 * realms with a key of their own pick up every new member with no entry of
 * their own, which is exactly right for a capability and exactly backwards
 * here: all three would declare themselves half-read. A record of its own
 * keeps the totality guard (a new realm fails to compile until it says where
 * it stands) without inheriting the default that would make it lie.
 *
 * It comes off in one commit when the pass lands, and the notice disappears
 * from every page of that realm at once.
 */
export const REGION_FIRST_PASS: Record<Region, boolean> = {
  [Region.EU]: false,
  [Region.NA]: false,
  [Region.ASIA]: false,
  /**
   * Read through a credential measured in a request a second, so one pass over
   * the realm is weeks rather than hours (see `refreshCadenceMs`, whose CN
   * cadences run 21 to 365 days). The accounts that played inside 24 hours are
   * covered; the long tail is what is still arriving.
   */
  [Region.CN]: true,
  [Region.RU]: false,
};

/**
 * Whether `region` is served AND still on its first pass.
 *
 * Guarded on `REGIONS` like `regionHas`, so a realm that is declared but not
 * served can never put a notice on a page nobody can reach.
 */
export function regionIsOnFirstPass(region: Region): boolean {
  return (
    (REGIONS as readonly Region[]).includes(region) &&
    REGION_FIRST_PASS[region]
  );
}
