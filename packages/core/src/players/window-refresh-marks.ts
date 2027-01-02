/**
 * How far the hourly window refresh has got, as values in and values out, so
 * the rule that decides what a redeploy costs is tested without a database.
 */

/** At most this much of the crossing timeline per selection, which bounds the
 * selection while a backlog is being caught up. */
export const SLICE_MS = 6 * 60 * 60 * 1000;

/**
 * The end of the next selection: one slice past the mark, never past the
 * instant the tick started (fixed at the start, or a caught-up tick would
 * chase the clock with ever smaller selections). Null once there is nothing
 * left to select.
 */
export function sliceEnd(mark: Date, end: Date, sliceMs = SLICE_MS): Date | null {
  const to = new Date(Math.min(end.getTime(), mark.getTime() + sliceMs));
  return to > mark ? to : null;
}

/**
 * The mark to store once a batch is done: everything before the next
 * unprocessed crossing is finished, and the mark is exclusive, so it steps
 * just short of that crossing (another account may share its instant and must
 * be selected again). With nothing left in the slice, the whole slice is done.
 */
export function markAfterBatch(next: { crossedAt: Date } | undefined, to: Date): Date {
  return next ? new Date(next.crossedAt.getTime() - 1) : to;
}
