/**
 * The performance suite: what one request COSTS, in operations rather than in
 * seconds.
 *
 *   pnpm --filter @unicum.gg/web test:perf
 *
 * Its own suite rather than a member of `pnpm test` because it needs a
 * database, and this repository's rule is that a test which skips when its
 * dependency is absent is a test that never runs. It reads and never writes,
 * so it is safe against the production database the local `.env.local` points
 * at, and it asserts counts rather than durations so that being 32ms away from
 * that database changes none of its figures.
 */
import { after } from "node:test";

import { closeDbPools } from "@unicum.gg/core/db";

import { criticalPathTests } from "./critical-path";

criticalPathTests();

// The pool holds the process open otherwise, and a suite that never exits reads
// as a hung test rather than a passing one. In `after` rather than a `finally`
// on a promise, so the runner closes it once every case has had its turn.
after(async () => {
  await closeDbPools().catch(() => {});
});
