import { isRegion, type Region } from "@unicum.gg/wargaming";
import { RegionCapability, regionHas } from "@unicum.gg/shared/regions/capabilities";

/**
 * The decisions behind "Remove my profile", apart from the route that acts on
 * them (`/api/account/profile`).
 */

/**
 * A linked Wargaming account as Better Auth stores it, `<region>-<account id>`,
 * or null for anything else.
 */
export function parseWargamingAccount(
  key: string | null | undefined,
): { region: Region; accountId: number } | null {
  const match = key?.match(/^([a-z]+)-(\d+)$/);
  if (!match) return null;
  const [, region, id] = match;
  const accountId = Number(id);
  return isRegion(region!) && Number.isSafeInteger(accountId) ? { region, accountId } : null;
}

/**
 * Whether a player on this realm can remove their profile: only where the
 * erasure runs (`RegionCapability.AccountErasure`), since that is what keeps a
 * removed account out afterwards. On any other realm the sweep and the roster
 * walks would write the profile straight back.
 */
export function removalAvailable(region: Region): boolean {
  return regionHas(region, RegionCapability.AccountErasure);
}

/**
 * Whether what the player typed confirms the removal: their nickname, as the
 * dialog shows it.
 *
 * Case and surrounding spaces do not matter, since the point is that they
 * stopped and read what it does, not that they can spell it twice. The
 * nickname is the one the dialog displays and the route compares against, the
 * session's, so the two can never disagree about what was asked for.
 */
export function confirmsRemoval(typed: unknown, nickname: string | null | undefined): boolean {
  if (typeof typed !== "string" || !nickname) return false;
  return typed.trim().toLowerCase() === nickname.trim().toLowerCase();
}
