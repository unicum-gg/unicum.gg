import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  DB_RETRY_DELAYS_MS,
  isTransientDbError,
  retryOnTransientDb,
} from "./transient";

/** An error carrying a `code`, as a driver hands one over. */
function coded(code: string, message = code): Error & { code: string } {
  return Object.assign(new Error(message), { code });
}

/** What Drizzle hands a caller: its own error with the driver's as `cause`. */
function wrapped(cause: unknown, depth = 1): Error {
  let err: unknown = cause;
  for (let hop = 0; hop < depth; hop += 1) {
    err = Object.assign(new Error("Failed query: select 1"), { cause: err });
  }
  return err as Error;
}

describe("isTransientDbError", () => {
  test("reads the socket failure that ended the CN marks sweep", () => {
    // The shape from the 2026-12-31 log: Drizzle's own error, the driver's
    // `read ETIMEDOUT` as its cause, and no SQLSTATE anywhere.
    assert.equal(isTransientDbError(wrapped(coded("ETIMEDOUT", "read ETIMEDOUT"))), true);
  });

  test("looks past more than one wrapper", () => {
    // A socket failure arrives wrapped twice: the driver wraps the socket's
    // error and Drizzle wraps the driver's.
    assert.equal(isTransientDbError(wrapped(coded("ECONNRESET"), 2)), true);
  });

  test("reads a connection SQLSTATE and the connection budget running full", () => {
    assert.equal(isTransientDbError(wrapped(coded("08006"))), true);
    assert.equal(isTransientDbError(wrapped(coded("53300"))), true);
    assert.equal(isTransientDbError(wrapped(coded("57P03"))), true);
  });

  test("refuses a statement the database answered", () => {
    // The whole point of the narrowing: a unique violation is a bug or a
    // rename to handle, never a wait to sit out, and retrying it would report
    // it as a blip. 42703 is an undefined column, which no delay repairs.
    assert.equal(isTransientDbError(wrapped(coded("23505"))), false);
    assert.equal(isTransientDbError(wrapped(coded("42703"))), false);
  });

  test("refuses what carries no code at all", () => {
    assert.equal(isTransientDbError(new Error("boom")), false);
    assert.equal(isTransientDbError(null), false);
    assert.equal(isTransientDbError(undefined), false);
    assert.equal(isTransientDbError("ETIMEDOUT"), false);
  });

  test("terminates on a cause that points back at its own error", () => {
    const loop = new Error("round and round") as Error & { cause?: unknown };
    loop.cause = loop;
    assert.equal(isTransientDbError(loop), false);
  });
});

describe("retryOnTransientDb", () => {
  test("waits the published delays in order and returns the answer", async () => {
    const slept: number[] = [];
    let calls = 0;
    const value = await retryOnTransientDb(
      async () => {
        calls += 1;
        if (calls <= 2) throw wrapped(coded("ETIMEDOUT", "read ETIMEDOUT"));
        return "rows";
      },
      { sleep: async (ms) => void slept.push(ms) },
    );
    assert.equal(value, "rows");
    assert.equal(calls, 3);
    assert.deepEqual(slept, [DB_RETRY_DELAYS_MS[0], DB_RETRY_DELAYS_MS[1]]);
  });

  test("rethrows a statement error on the first attempt, without waiting", async () => {
    const slept: number[] = [];
    let calls = 0;
    await assert.rejects(
      retryOnTransientDb(
        async () => {
          calls += 1;
          throw wrapped(coded("23505", "duplicate key"));
        },
        { sleep: async (ms) => void slept.push(ms) },
      ),
      // The driver's own error rather than one of ours: the cause is what says
      // what really failed, and a caller reading it must still find it.
      (err: unknown) => (err as { cause?: { code?: string } }).cause?.code === "23505",
    );
    assert.equal(calls, 1);
    assert.deepEqual(slept, []);
  });

  test("gives up once the delays run out, rather than waiting for ever", async () => {
    const slept: number[] = [];
    let calls = 0;
    await assert.rejects(
      retryOnTransientDb(
        async () => {
          calls += 1;
          throw wrapped(coded("ETIMEDOUT", "read ETIMEDOUT"));
        },
        { sleep: async (ms) => void slept.push(ms) },
      ),
      (err: unknown) =>
        (err as { cause?: { code?: string } }).cause?.code === "ETIMEDOUT",
    );
    assert.equal(calls, DB_RETRY_DELAYS_MS.length + 1);
    assert.deepEqual(slept, [...DB_RETRY_DELAYS_MS]);
  });

  test("tells its caller before each wait, so a pass can log the gap", async () => {
    const told: { attempt: number; delayMs: number }[] = [];
    let calls = 0;
    await retryOnTransientDb(
      async () => {
        calls += 1;
        if (calls === 1) throw wrapped(coded("CONNECTION_CLOSED"));
        return null;
      },
      {
        sleep: async () => {},
        onRetry: (attempt, delayMs) => void told.push({ attempt, delayMs }),
      },
    );
    assert.deepEqual(told, [{ attempt: 1, delayMs: DB_RETRY_DELAYS_MS[0] }]);
  });
});
