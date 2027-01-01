import type { Region } from "@unicum.gg/wargaming";
import { getVehicleEncyclopedia } from "@unicum.gg/core/wargaming/wot/tanks/encyclopedia";
import { wg } from "../wargaming/client";
import { foldPortalMarks, type MarkReading } from "./mark-readings";

export type { MarkReading } from "./mark-readings";

/**
 * A player's Marks of Excellence per tank (tankId -> reading), from the WoT
 * portal. The public API doesn't expose marks, so this is our only source.
 *
 * Null when the portal answered nothing (see `foldPortalMarks`), an empty map
 * when it read a garage holding no gun that can carry a mark. Fail-open: portal
 * blips are part of normal operation, so a failure returns null (marks stay as
 * they were this cycle) rather than throwing into the refresh.
 */
export async function fetchPlayerMarkReadings(
  region: Region,
  accountId: number,
): Promise<Map<number, MarkReading> | null> {
  try {
    const [rows, encyclopedia] = await Promise.all([
      wg.region(region).portal.profile.vehicleMarks({ accountId }),
      // An in-memory cached read per region, so the tier check costs this call
      // nothing it was not already paying.
      getVehicleEncyclopedia(region),
    ]);
    return foldPortalMarks(
      rows,
      (tankId) => encyclopedia[String(tankId)]?.tier ?? null,
    );
  } catch (err) {
    // Said out loud rather than swallowed. Failing open is right here, a portal
    // blip must cost this cycle's marks and never the snapshot, but silence
    // makes a realm that is BROKEN indistinguishable from one nobody has looked
    // up yet, and the two want opposite responses. China sent `en` to a portal
    // that refuses it and answered 400 on every single call for four weeks,
    // which this line would have reported on the first one instead of leaving
    // the three-marks board to say that nobody there had ever marked a gun.
    console.warn(`[marks] ${region}/${accountId} portal read failed:`, err);
    return null;
  }
}

/** The marks alone, for the counts that do not care when they were read. */
export function marksOf(readings: Map<number, MarkReading>): Map<number, number> {
  return new Map([...readings].map(([tankId, r]) => [tankId, r.marks]));
}
