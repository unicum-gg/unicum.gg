// Import the attachments of Wargaming's "Data Deletion Request" mails.
//
//   pnpm --filter @unicum.gg/worker erasure-import <zip|csv|folder>... [--dry] [--erase]
//
// Nothing depends on this: the hourly sweep finds every requested account on
// its own (see `@unicum.gg/core/erasure/detect`). It exists to act on a mail at
// once, and to check the sweep against one.
//
// --dry    records nothing and changes nothing: reports how many of the ids we
//          hold per realm and previews, inside a rolled-back transaction,
//          exactly how many rows erasing them would remove.
// --erase  erases what was recorded right away instead of leaving it to the
//          next tick of the cron.
import { ErasureReason, RegionCapability, regionsWith } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import {
  ERASE_BATCH,
  eraseAccounts,
  heldAccountIds,
  recordRequested,
} from "@unicum.gg/core/erasure/erase";
import { emptyReport, reportLines } from "@unicum.gg/core/erasure/report";
import { erasePending } from "@unicum.gg/core/erasure/sweep";
import { readRequestFiles } from "../erasure/request-files";

async function preview(region: Region, ids: number[], source: string): Promise<void> {
  const held = await heldAccountIds(region, ids);
  let rows = 0;
  let replays = 0;
  const signedIn: string[] = [];
  for (let i = 0; i < held.length; i += ERASE_BATCH) {
    const outcome = await eraseAccounts(region, held.slice(i, i + ERASE_BATCH), {
      dryRun: true,
      register: { reason: ErasureReason.WargamingRequest, source },
    });
    rows += outcome.rows;
    replays += outcome.replays;
    signedIn.push(...outcome.signedIn);
  }
  console.log(
    `[erasure-import] ${region}: ${held.length} of ${ids.length} held; erasing them would remove ` +
      `${rows} row(s) and ${replays} replay(s)` +
      (signedIn.length > 0 ? `; signed-in accounts to close by hand: ${signedIn.join(", ")}` : ""),
  );
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dry = args.includes("--dry");
  const erase = args.includes("--erase");
  const paths = args.filter((a) => !a.startsWith("--"));
  if (paths.length === 0) {
    console.error("Name at least one .zip, .csv or folder.");
    process.exit(1);
  }
  const regions = regionsWith(RegionCapability.AccountErasure);
  const files = paths.flatMap((p) => readRequestFiles(p));
  for (const file of files) {
    console.log(`[erasure-import] ${file.source}: ${file.ids.length} id(s)`);
    if (dry) {
      for (const region of regions) await preview(region, file.ids, file.source);
    } else {
      await recordRequested(regions, file.ids, file.source);
    }
  }
  if (dry || !erase) {
    if (!dry) console.log("[erasure-import] recorded; the next tick of the cron erases them.");
    return;
  }
  for (const region of regions) {
    const report = emptyReport(region);
    await erasePending(region, report, Number.POSITIVE_INFINITY);
    for (const line of reportLines(report)) console.log(line);
  }
}

void main().then(() => process.exit(0));
