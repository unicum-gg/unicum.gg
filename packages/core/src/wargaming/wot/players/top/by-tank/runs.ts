// Which snapshot of a (player, vehicle) run the by-tank walk keeps.
//
// Its own module, and a light one on purpose: `cron.ts` beside it imports the
// database and the encyclopedia, so a unit test cannot load that file without
// `env.ts` refusing to validate. This half takes rows and decides which ones
// count, which is the part a mistake would silently corrupt every per-tank
// leaderboard with.

/** The columns this reducer reads. The walk's rows carry many more. */
export type RunRow = {
  player_id: number | string;
  tank_id: number | string;
};

/**
 * Keep the LAST row of each (player_id, tank_id) run.
 *
 * The walk reads `*_tank_snapshots` ordered by `(player_id, tank_id, battles)`
 * all ascending, so it matches the unique index exactly and Postgres streams it
 * with no sort (a `DISTINCT ON` with `battles DESC` forces a mixed-order sort
 * that spilled tens of GB and filled the disk). Because battles only ever grow,
 * the last row of a run is that vehicle's newest snapshot, so the reducer holds
 * one row back and emits it when the run changes.
 *
 * `flush` is what makes the walk's slicing safe. The walk runs in slices of
 * accounts, one transaction each, so that it never pins the vacuum horizon for
 * ten hours; a run cannot cross an account boundary, so the row held back at
 * the end of a slice is complete and is emitted there. Forgetting that flush
 * would drop one vehicle per slice, silently, which is 1,300 vehicles a walk.
 */
export function createRunReducer<T extends RunRow>(emit: (row: T) => void) {
  let pending: T | null = null;
  let pendingKey = "";
  return {
    take(rows: readonly T[]): void {
      for (const row of rows) {
        const key = `${row.player_id}:${row.tank_id}`;
        if (key !== pendingKey) {
          if (pending) emit(pending);
          pendingKey = key;
        }
        pending = row; // ascending battles -> last row of the run is latest
      }
    },
    /** Emit the row held back, at the end of a slice or of the whole walk. */
    flush(): void {
      if (pending) {
        emit(pending);
        pending = null;
        pendingKey = "";
      }
    },
  };
}
