import assert from "node:assert/strict";
import test from "node:test";

import { tallyQueries } from "@unicum.gg/core/db/query-tally";
import { eraseAccounts, erasureReasonOf } from "@unicum.gg/core/erasure/erase";
import { ErasureAction, REGIONAL_TARGETS } from "@unicum.gg/core/erasure/plan";
import { globalStatements } from "@unicum.gg/core/erasure/statements";
import { liveControls, nextBatch } from "@unicum.gg/core/erasure/sweep";
import { ErasureReason } from "@unicum.gg/shared";
import { Region } from "@unicum.gg/wargaming";

const REGION = (process.env.TEST_REGION ?? "eu") as Region;

/**
 * Ids no realm issues, so the erasure below matches nothing. It runs as a dry
 * run, whose transaction is rolled back, so even the registry rows it writes to
 * reach the battles trigger never land: this suite still changes nothing.
 */
const NOBODY = Array.from({ length: 50 }, (_, i) => -1 - i);

export function erasureTests(): void {
  test("Statements: an erasure is one statement per table, whatever the batch", async () => {
    const { value, tally } = await tallyQueries(() =>
      eraseAccounts(REGION, NOBODY, {
        dryRun: true,
        register: { reason: ErasureReason.WargamingRequest, source: "perf" },
      }),
    );
    assert.equal(value.held, 0, "a negative id matched a player row");
    // The registry insert and the player lookup; every target but the ones
    // found through a player row, which are skipped with none held; every
    // global step; then the replays, the signed-in lookup and the mark.
    const regional = REGIONAL_TARGETS.filter(
      (t) => t.action !== ErasureAction.DeleteByPlayer,
    ).length;
    const expected = 2 + regional + globalStatements(REGION, NOBODY).length + 3;
    assert.equal(
      tally.statements.length,
      expected,
      `the erasure issued ${tally.statements.length} statements instead of ${expected}: a statement per account has crept in`,
    );
  });

  test("Statements: whether a profile is erased is ONE query", async () => {
    // Asked on every cold profile assembly, so it must stay a single lookup.
    const { value, tally } = await tallyQueries(() => erasureReasonOf(REGION, NOBODY[0]!));
    assert.equal(value, null);
    assert.equal(tally.statements.length, 1);
  });

  test("Statements: the sweep picks its live control accounts in ONE query", async () => {
    const { value, tally } = await tallyQueries(() => liveControls(REGION));
    assert.ok(value.length > 0, `no played account on ${REGION}: the sweep would read nothing`);
    assert.equal(tally.statements.length, 1);
  });

  test("Statements: the sweep reads a batch of accounts in ONE query", async () => {
    const { value, tally } = await tallyQueries(() => nextBatch(REGION, 0));
    assert.ok(value.length > 0, `no account on ${REGION}: this measured an empty read`);
    assert.equal(tally.statements.length, 1);
  });
}
