import {
  getStoredPlayerClanHistory,
  loadPlayerClanHistoryFromWG,
  storePlayerClanHistory,
} from "@unicum.gg/core/players/clan-history";
import type { Region } from "@unicum.gg/wargaming";
import {
  RegionCapability,
  regionHas,
  type PlayerClanHistoryFull,
} from "@unicum.gg/shared";
import { discoverClans } from "./clans";

function collectClanIds(data: PlayerClanHistoryFull): number[] {
  const ids = new Set<number>();
  if (data.currentStint) ids.add(data.currentStint.clan.id);
  for (const s of data.pastStints) ids.add(s.clan.id);
  return Array.from(ids);
}

/**
 * For never-before-seen players, fetch their full clan history once
 * and enqueue every clan they have ever been in. Fire-and-forget.
 * Skips if a cached history already exists (player page visit covered it).
 *
 * Gated on `PlayerPortalSweep` rather than on `Players`, and the gate lives here
 * rather than at the call site so no later caller can forget it: this fires
 * once per account the snapshot path has never seen, which during a realm's
 * bring-up is every account it touches, and it is one unpaced Wargaming call
 * each. Measured on China, 2026-12-02: 482 of the realm's 1,015 quota refusals
 * over twenty minutes came from right here, more than the pipeline and twenty
 * times every clan call put together, on a realm whose clan list was the thing
 * waiting to land.
 *
 * Nothing is lost on a realm where it is off, only deferred: the profile's own
 * load path reads the same history from Wargaming when it finds none stored,
 * so a page view fills it in. What this adds is the warming, which is worth
 * having wherever the budget is not the binding constraint.
 *
 * The PORTAL half of the sweep, which is why it is no longer the same flag as
 * the snapshot pipeline that calls it: `accountClanHistory` goes through
 * `portal/wot/clans`, so each of these fires into the bucket the clan rotation
 * drains from, while the pipeline above it spends the documented-API one. The
 * early return here is therefore exactly what lets a realm fill its accounts
 * without touching its rotation's second.
 */
export function discoverFromClanHistoryBackground(
  region: Region,
  accountId: number,
): void {
  if (!regionHas(region, RegionCapability.PlayerPortalSweep)) return;
  void (async () => {
    try {
      const cached = await getStoredPlayerClanHistory(region, accountId);
      if (cached) return;
      const history = await loadPlayerClanHistoryFromWG(region, accountId);
      await storePlayerClanHistory(region, accountId, history);
      const ids = collectClanIds(history);
      if (ids.length > 0) await discoverClans(region, ids);
    } catch (err) {
      console.warn(
        `[spider] clan history fetch failed for ${region}/${accountId}:`,
        err instanceof Error ? err.message : err,
      );
    }
  })();
}
