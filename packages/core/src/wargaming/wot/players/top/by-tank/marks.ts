/** The mark levels a holder row is kept for, highest first. */
export const MARK_LEVELS = [3, 2, 1] as const;
export type MarkLevel = (typeof MARK_LEVELS)[number];

/**
 * When each mark level first shows up in one (player, vehicle) history, fed the
 * walk's rows in ascending battles and reset between pairs.
 *
 * A row whose marks are unknown says nothing either way and is skipped. Marks
 * never come off a gun, so the first row at a level or above is the first time
 * we saw it, and any known row below before it means we saw it being earned.
 */
export function createMarkProgress() {
  const firstAt: (number | null)[] = [null, null, null, null];
  const seenBelow = [false, false, false, false];
  return {
    reset(): void {
      firstAt.fill(null);
      seenBelow.fill(false);
    },
    see(battles: number, marks: unknown): void {
      if (marks == null) return;
      const m = Number(marks);
      for (const level of MARK_LEVELS) {
        if (firstAt[level] != null) continue;
        if (m >= level) firstAt[level] = battles;
        else seenBelow[level] = true;
      }
    },
    firstAt: (level: MarkLevel) => firstAt[level],
    observed: (level: MarkLevel) => seenBelow[level],
  };
}
