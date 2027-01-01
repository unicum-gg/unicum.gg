import { MIN_MARKS_TIER } from "@unicum.gg/shared/constants/marks";
import type { PortalVehicleMarks } from "@unicum.gg/wargaming";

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
 * The portal's garage rows folded into readings, or null when the portal
 * answered nothing at all.
 *
 * Null and empty are different answers, and reading them alike is what made an
 * account with no gun from tier V up look like a portal failure forever: its
 * rows all drop below `MIN_MARKS_TIER`, the map comes back empty, nothing is
 * written, and every pass asks again. So an empty map means "the portal read
 * this garage and no gun can carry a mark", which is a result to store, and
 * null means "no garage came back" (a blip, or a schema we cannot read), which
 * must never overwrite a good row.
 */
export function foldPortalMarks(
  rows: PortalVehicleMarks[],
  tierOf: (tankId: number) => number | null,
): Map<number, MarkReading> | null {
  if (rows.length === 0) return null;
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
    const tier = tierOf(r.tankId);
    if (tier == null || tier < MIN_MARKS_TIER) continue;
    map.set(r.tankId, { marks: r.marksOnGun, battles: r.battles });
  }
  return map;
}

/**
 * Whether a refresh that found no new battles should still ask the portal.
 *
 * Only when the account's marks have never been read, and only on a path
 * allowed to spend the portal at all (the bulk pipeline is not). The refresh
 * reads marks when it is the one to discover new battles, and the pipeline
 * usually gets there first, so a page view landing within the hour after it
 * took the fast path and skipped the portal: razboem (EU, 2027-01-01) had a
 * three-mark Bélier on the portal and not one mark in 66 stored snapshots,
 * viewed half an hour after the pipeline's daily snapshot. "Never read" is one
 * read per account for good, since the read itself is what writes the row.
 */
export function readsUnreadMarks({
  fetchMarks,
  everRead,
}: {
  fetchMarks: boolean;
  everRead: boolean;
}): boolean {
  return fetchMarks && !everRead;
}
