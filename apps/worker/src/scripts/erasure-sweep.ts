// Run the account erasure sweep by hand.
//
//   pnpm --filter @unicum.gg/worker erasure-sweep [eu|na|asia] [--minutes N]
//   pnpm --filter @unicum.gg/worker erasure-sweep eu --dry [--from ACCOUNT_ID] [--limit N]
//
// Without --dry, one tick of the cron (`@unicum.gg/core/erasure/sweep`): erase
// what is confirmed, settle yesterday's candidates, walk on, erase again,
// within --minutes (20 by default). Its Discord lines are printed, not posted.
//
// --dry walks --limit accounts (1,000 by default) from --from and prints which
// ones read as erased, recording and changing nothing: what to run before
// trusting the rule on a realm, or after Wargaming changes something.
import { RegionCapability } from "@unicum.gg/shared";
import { findErased, liveControls, nextBatch, sweepTick } from "@unicum.gg/core/erasure/sweep";
import { reportLines } from "@unicum.gg/core/erasure/report";
import { numberArg, regionArgs } from "./args";

async function dryWalk(region: Parameters<typeof nextBatch>[0], from: number, limit: number) {
  let cursor = from;
  let asked = 0;
  let signalled = 0;
  const erased: number[] = [];
  const controls = await liveControls(region);
  while (asked < limit) {
    const batch = await nextBatch(region, cursor);
    if (batch.length === 0) break;
    const found = await findErased(region, batch, controls);
    asked += batch.length;
    signalled += found.signalled;
    erased.push(...found.erased);
    cursor = batch[batch.length - 1]!.accountId;
  }
  console.log(
    `[erasure-sweep] ${region} (dry): ${asked} asked up to id ${cursor}, ${signalled} read as ` +
      `vanished or reset, ${erased.length} with no name leading back (${((erased.length / Math.max(asked, 1)) * 100).toFixed(2)}%)`,
  );
  if (erased.length > 0) console.log(`  ${erased.join(", ")}`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const regions = regionArgs(RegionCapability.AccountErasure);
  for (const region of regions) {
    if (args.includes("--dry")) {
      await dryWalk(region, numberArg("--from") ?? 0, numberArg("--limit") ?? 1_000);
      continue;
    }
    const report = await sweepTick(region, (numberArg("--minutes") ?? 20) * 60 * 1000);
    console.log(`[erasure-sweep] ${region}:`, JSON.stringify(report));
    for (const line of reportLines(report)) console.log(line);
  }
}

void main().then(() => process.exit(0));
