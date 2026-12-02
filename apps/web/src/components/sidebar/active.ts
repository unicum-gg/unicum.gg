import { StrongholdTier } from "@unicum.gg/shared";
import { regionFromPathname } from "@unicum.gg/wargaming";

/** The path as the sections declare it: no query, no region segment. */
function sectionPath(href: string): string {
  const path = href.split(/[?#]/)[0] ?? "";
  const segments = path.split("/").filter(Boolean);
  if (regionFromPathname(path) !== null) segments.shift();
  return `/${segments.join("/")}`;
}

/**
 * The section pages whose path is also the parent of every entity's own page
 * (`/players/Straik`, `/tanks/is-3`). A board lists a thousand accounts out of
 * millions, so a profile is not one of its entries and must not light it up;
 * only its own variants do (the language boards under `lang/`). A vehicle's
 * page is no more the Performances table than it is the Specifications one
 * (it opens on its own Specifications tab), so it lights neither: every
 * catalogue tab has a link of its own and is matched exactly.
 */
const BOARD_PARENTS: Record<string, readonly string[]> = {
  "/players": ["lang"],
  "/clans": ["lang"],
  "/tanks": [],
};

/**
 * Pages that belong to a link without sitting under it: the sidebar's
 * Stronghold entry opens the tier X Skirmish board, and the other tiers' boards
 * are its tabs, siblings of it in the URL.
 */
function linkPathOf(current: string): string {
  const skirmish = current.match(/^\/clans\/stronghold\/([^/]+)$/)?.[1];
  if (
    skirmish &&
    skirmish !== StrongholdTier.Advances &&
    (Object.values(StrongholdTier) as string[]).includes(skirmish)
  ) {
    return `/clans/stronghold/${StrongholdTier.T10}`;
  }
  return current;
}

/**
 * Which link the current page belongs to: the one naming it exactly, else the
 * deepest one it sits under. A player's, clan's or vehicle's own page lights up
 * nothing (`BOARD_PARENTS`).
 *
 * The region is set aside on both sides, since the links are built for the
 * reader's region and the EU ones carry none (`/players` is `/eu/players`).
 */
export function activeLinkHref(
  hrefs: readonly string[],
  pathname: string,
): string | null {
  const current = linkPathOf(sectionPath(pathname));
  let best: string | null = null;
  let bestLength = 0;
  for (const href of hrefs) {
    const path = sectionPath(href);
    if (path === current) return href;
    if (
      path !== "/" &&
      current.startsWith(`${path}/`) &&
      path.length > bestLength &&
      underEntry(path, current)
    ) {
      best = href;
      bestLength = path.length;
    }
  }
  return best;
}

/** Whether `current`, which sits under `path`, is one of that link's entries. */
function underEntry(path: string, current: string): boolean {
  const variants = BOARD_PARENTS[path];
  if (!variants) return true;
  const next = current.slice(path.length + 1).split("/")[0] ?? "";
  return variants.includes(next);
}
