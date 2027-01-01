/**
 * Whether a failed statement is the NETWORK rather than the query, and how long
 * to wait before asking it again.
 *
 * A cron tick and a hand-run pass are held to different standards, and the
 * difference is what is behind them: a tick that dies is absorbed by the next
 * one ten seconds or fifteen minutes later, where a pass measured in days has
 * nothing at all. The CN marks sweep measured that on 2026-12-31, ending after
 * 25,383 accounts on a single `read ETIMEDOUT` between this machine and the
 * production database, then sitting dead for nineteen hours because the only
 * thing that would have restarted it was a person reading a log.
 *
 * Narrowed to the failures that clear on their own, deliberately. Degrading a
 * constraint violation or a missing column into a slower retry would hide a
 * real bug behind a minute of patience and report it as a network blip, which
 * is the line `isTagCollision` draws one folder over and for the same reason.
 */

/**
 * Driver failures, which carry no SQLSTATE at all: the connection never got an
 * answer to read, so there is no server to have answered with a code.
 *
 * The node socket codes first, then postgres.js's own, for a connection the
 * pool closed under a statement already in flight.
 */
const TRANSIENT_DRIVER_CODES = new Set([
  "ECONNRESET",
  "ETIMEDOUT",
  "EPIPE",
  "ENOTFOUND",
  "ECONNREFUSED",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EAI_AGAIN",
  "CONNECTION_CLOSED",
  "CONNECTION_ENDED",
  "CONNECTION_DESTROYED",
  "CONNECT_TIMEOUT",
]);

/**
 * SQLSTATEs that say "not now" rather than "not ever": the whole connection
 * class, the three shutdown states, and the connection budget running full,
 * which this server has done before (99 backends on 2026-08-20, which is why
 * `max_connections` is 200 today).
 */
const TRANSIENT_SQLSTATES = new Set([
  "08000",
  "08001",
  "08003",
  "08004",
  "08006",
  "08007",
  "57P01",
  "57P02",
  "57P03",
  "53300",
]);

/**
 * How far down a cause chain to look.
 *
 * Drizzle wraps a failed statement in `DrizzleQueryError` and keeps the
 * driver's own error as `cause`, and for a socket failure that driver error
 * wraps the socket's, so the code sits TWO levels down and a check on either
 * the error or its immediate cause finds nothing. Bounded rather than followed
 * to the end because a cause may point back at its own error, and a sweep must
 * not hang deciding whether to carry on.
 */
const MAX_CAUSE_HOPS = 5;

/** Whether this failure is the connection rather than the statement. */
export function isTransientDbError(err: unknown): boolean {
  let link: unknown = err;
  for (let hop = 0; hop < MAX_CAUSE_HOPS; hop += 1) {
    if (link === null || typeof link !== "object") return false;
    const code = (link as { code?: unknown }).code;
    if (
      typeof code === "string" &&
      (TRANSIENT_DRIVER_CODES.has(code) || TRANSIENT_SQLSTATES.has(code))
    ) {
      return true;
    }
    link = (link as { cause?: unknown }).cause;
  }
  return false;
}

/**
 * What to wait between attempts, and therefore how patient this is: 66 seconds
 * across four retries.
 *
 * Short at first because the failure it was written for is a blip that clears
 * in seconds, and bounded because a pass that cannot reach the database after
 * a minute is not meeting a blip, it is meeting an outage. Ending there and
 * saying so is better than a loop waiting for ever, since every caller of this
 * is resumable and the next run picks up where this one stopped.
 */
export const DB_RETRY_DELAYS_MS = [1_000, 5_000, 15_000, 45_000] as const;

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Run a statement, waiting out a connection that is not answering.
 *
 * A non-transient failure is rethrown on the first attempt, with its own stack
 * rather than a retry's, and so is a transient one that outlasts every delay.
 */
export async function retryOnTransientDb<T>(
  run: () => Promise<T>,
  opts: {
    /** Told before each wait, so a long pass can say in its log that it had to
     * wait rather than leaving an unexplained gap between two lines. */
    onRetry?: (attempt: number, delayMs: number, err: unknown) => void;
    /** Injectable so a test can drive the schedule without spending it. */
    sleep?: (ms: number) => Promise<void>;
  } = {},
): Promise<T> {
  const sleep = opts.sleep ?? wait;
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await run();
    } catch (err) {
      const delay = DB_RETRY_DELAYS_MS[attempt];
      if (delay === undefined || !isTransientDbError(err)) throw err;
      opts.onRetry?.(attempt + 1, delay, err);
      await sleep(delay);
    }
  }
}
