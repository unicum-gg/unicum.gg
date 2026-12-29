import { MIN_MARKS_TIER } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { getVehicleEncyclopedia } from "@unicum.gg/core/wargaming/wot/tanks/encyclopedia";
import { wg } from "../wargaming/client";

/**
 * One vehicle's Marks of Excellence as the portal read them, and the battles
 * the vehicle had at that moment, which is the state the marks describe.
 *
 * The battles are what dates a mark. Our own snapshots of a vehicle trail the
 * portal (the pipeline writes them when it gets round to the account), so a
 * reading is not a fact about the newest snapshot we hold: on 2026-12-08 a
 * player read at 93 battles with three marks was stored as three marks at 84,
 * the battles of a snapshot taken hours earlier, and listed nine battles faster
 * than he was. Null when the portal did not say.
 */
export type MarkReading = { marks: number; battles: number | null };

/**
 * A player's Marks of Excellence per tank (tankId -> reading), from the WoT
 * portal. The public API doesn't expose marks, so this is our only source.
 *
 * Fail-open: portal blips are part of normal operation, so a failure returns an
 * empty map (marks stay null this cycle) rather than throwing into the refresh.
 */
export async function fetchPlayerMarkReadings(
  region: Region,
  accountId: number,
): Promise<Map<number, MarkReading>> {
  try {
    const [rows, encyclopedia] = await Promise.all([
      wg.region(region).portal.profile.vehicleMarks({ accountId }),
      // An in-memory cached read per region, so the tier check below costs this
      // call nothing it was not already paying.
      getVehicleEncyclopedia(region),
    ]);
    const map = new Map<number, MarkReading>();
    for (const r of rows) {
      // Marks are 0-3 by definition. Anything else means the portal handed us a
      // different column than we think (its rows are positional and the order
      // moves between responses, which is exactly how battle counts once ended
      // up stored as marks), so drop the value instead of persisting nonsense.
      if (!Number.isInteger(r.marksOnGun) || r.marksOnGun < 0 || r.marksOnGun > 3) {
        continue;
      }
      // The same failure, wearing a value the scale happens to allow. A gun
      // carries no mark below tier V, so a 1, 2 or 3 there is a vehicle with
      // one, two or three battles whose battle count landed in this column, and
      // nothing in the value itself can tell it apart. Measured on EU over
      // 2,000 accounts: of 101 marks stored below tier V, 86 were exactly the
      // vehicle's battle count and not one gun had more than ten battles, while
      // tier V had 3,335 of its 3,360 over ten.
      const tier = encyclopedia[String(r.tankId)]?.tier;
      if (tier == null || tier < MIN_MARKS_TIER) continue;
      map.set(r.tankId, { marks: r.marksOnGun, battles: r.battles });
    }
    return map;
  } catch (err) {
    // Said out loud rather than swallowed. Failing open is right here, a portal
    // blip must cost this cycle's marks and never the snapshot, but silence
    // makes a realm that is BROKEN indistinguishable from one nobody has looked
    // up yet, and the two want opposite responses. China sent `en` to a portal
    // that refuses it and answered 400 on every single call for four weeks,
    // which this line would have reported on the first one instead of leaving
    // the three-marks board to say that nobody there had ever marked a gun.
    console.warn(`[marks] ${region}/${accountId} portal read failed:`, err);
    return new Map();
  }
}

/** The marks alone, for the counts that do not care when they were read. */
export function marksOf(readings: Map<number, MarkReading>): Map<number, number> {
  return new Map([...readings].map(([tankId, r]) => [tankId, r.marks]));
}
