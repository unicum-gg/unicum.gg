/**
 * The performance suite: what one request COSTS, in operations rather than in
 * seconds.
 *
 *   pnpm --filter @unicum.gg/web test:perf
 *
 * Its own suite rather than a member of `pnpm test` because it needs a
 * database, and this repository's rule is that a test which skips when its
 * dependency is absent is a test that never runs. It reads and never writes
 * (the erasure case runs as a dry run, whose transaction is rolled back), so
 * it is safe against the production database the local `.env.local` points
 * at, and it asserts counts rather than durations so that being 32ms away from
 * that database changes none of its figures.
 */
import { after } from "node:test";

import { closeDbPools } from "@unicum.gg/core/db";
import { closeRedis } from "@unicum.gg/core/redis";

import { boardsTests } from "./boards";
import { criticalPathTests } from "./critical-path";
import { erasureTests } from "./erasure";
import { readsTests } from "./reads";

criticalPathTests();
boardsTests();
readsTests();
erasureTests();

/**
 * Hand the process back once every case has had its turn.
 *
 * **Both halves are needed, and only one of them was here.** A Postgres pool
 * holds the event loop open, which this already drained; so does an idle Redis
 * connection, which it did not, and the loaders under test reach Redis through
 * their own caches. The suite therefore printed all three results, passed all
 * three assertions, and then sat there: measured on 2026-12-28, one run was
 * still alive **two hours and forty minutes** after its last line, and a second
 * was found beside it from an earlier session. A suite that never exits reads
 * as a hung test rather than a passing one, and cannot run in CI at all.
 *
 * In `after` rather than a `finally` on a promise, so nothing is closed while a
 * later case still needs it.
 */
after(async () => {
  await closeDbPools().catch(() => {});
  await closeRedis().catch(() => {});
});
