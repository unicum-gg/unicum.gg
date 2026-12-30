import { isRegion } from "@unicum.gg/wargaming";
import { REGIONAL_PAGES } from "@/proxy-routes.generated";

/**
 * The parameters Google puts on a landing URL to name the click it billed.
 *
 * Three rather than one, because which one arrives depends on the surface and
 * on what the visitor's browser allows: `gclid` is the ordinary Search click,
 * `gbraid` and `wbraid` are the ones used where third-party cookies are not
 * available (iOS above all), which is a large share of the traffic a game site
 * buys. Reading only `gclid` would have undercounted exactly the visitors most
 * likely to arrive on a phone.
 */
export const CLICK_IDS = ["gclid", "gbraid", "wbraid"];

/**
 * The second segments under `/players/` that are a SECTION rather than a
 * nickname, derived from the generated route patterns instead of listed here.
 *
 * A hand-kept copy would be wrong the first time a section is added, silently
 * and in the direction that matters: the new section's URL would read as a
 * player's profile and count as the thing we are trying to measure.
 */
const PLAYER_SECTIONS = new Set(
  REGIONAL_PAGES.filter((pattern) => pattern.startsWith("/players/"))
    .map((pattern) => pattern.split("/")[2])
    .filter((segment) => segment !== "[nickname]"),
);

/** Whether a path, already stripped of its locale, is one player's profile. */
export function isPlayerProfile(pathname: string): boolean {
  const [region, section, third] = pathname.split("/").filter(Boolean);
  return (
    isRegion(region) &&
    section === "players" &&
    third !== undefined &&
    !PLAYER_SECTIONS.has(third)
  );
}

/** Whether a landing URL's query names a click Google billed us for. */
export function hasClickId(search: string): boolean {
  const params = new URLSearchParams(search);
  return CLICK_IDS.some((id) => params.get(id));
}
