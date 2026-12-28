import { type Logger } from "drizzle-orm";

/**
 * Counts the statements one piece of work issues, so a test can assert on them.
 *
 * **Why a count rather than a duration.** The endpoint bench measures warm
 * wall-clock against the production database from a developer's machine, and
 * its own header says what that costs: 32ms of round trip per sequential
 * statement, so nothing doing more than two reads in series can ever show under
 * the 100ms target, and two clean runs of the same build disagreed by up to 37%
 * because the figure carries the database's load at the instant it was taken.
 * A budget built on that flaps, which is why it had to be re-recorded and why a
 * rise has to be re-measured before it is believed.
 *
 * A statement COUNT carries none of that. It does not move with the database's
 * load, the network, the cache or the machine, so the same code answers the
 * same number every time and a change to it is a change to the code. It is also
 * the thing that actually makes these endpoints slow: a read issued per row
 * instead of once for the set costs its round trip every time, and that is
 * invisible to a timing taken while everything is warm.
 *
 * So the two are complementary and neither replaces the other: wall-clock says
 * whether today is slower than yesterday on this machine, and the tally says
 * whether the code asks the database for more than it used to, which is the
 * half a test can hold to a fixed number.
 */

/** One run's statements, in the order they were issued. */
export type Tally = {
  readonly statements: string[];
};

let active: { statements: string[] } | null = null;

/**
 * The Drizzle logger `db` is built with. It is inert outside `tallyQueries`:
 * one branch on a module-level variable per statement, which is nothing beside
 * the round trip it accompanies, so this ships in production rather than being
 * wired behind a build flag that would then be untested.
 */
export const tallyLogger: Logger = {
  logQuery(query: string) {
    active?.statements.push(query);
  },
};

/**
 * Run `fn` and report every statement it issued.
 *
 * Two things it deliberately does not do. It does not nest, since a second
 * region would silently steal the first one's statements, so it throws rather
 * than reporting a number nobody could read. And it counts the statements of
 * everything running on `db` while it is open, not only of `fn`, so a test that
 * uses it must not run two of these at once: the point is a figure that is the
 * same on every run, and sharing the counter with a concurrent caller is the
 * one way to lose that.
 *
 * It sees what goes through `db`. A query issued on `pgClient` directly (the
 * server-side cursors that stream `*_tank_snapshots`) does not pass the logger
 * and is not counted, which is correct for its purpose: those are deliberate
 * single scans, not the per-row reads this exists to catch.
 */
export async function tallyQueries<T>(
  fn: () => Promise<T>,
): Promise<{ value: T; tally: Tally }> {
  if (active) {
    throw new Error(
      "tallyQueries is already running: nesting would split one run's statements across two tallies",
    );
  }
  const run = { statements: [] as string[] };
  active = run;
  try {
    const value = await fn();
    return { value, tally: { statements: run.statements } };
  } finally {
    active = null;
  }
}

/**
 * How many statements a tally holds that read the given table.
 *
 * Matched on the table name appearing in the statement, which is enough for a
 * budget on "how many times does this endpoint go to `*_tank_snapshots`" and
 * deliberately not a parser: the question a test asks here is whether the
 * number went up, and a substring answers it without a dependency.
 */
export function statementsTouching(tally: Tally, table: string): number {
  return tally.statements.filter((s) => s.includes(table)).length;
}
