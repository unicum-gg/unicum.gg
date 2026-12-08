// Seed each vehicle's mark holders from the marks already stored in the tank
// snapshots.
//
//   pnpm --filter @unicum.gg/worker backfill-mark-holders [eu|na|asia|cn] \
//     [--from PLAYER_ID] [--limit N]
//
// `*_tank_mark_holders` is written from the moment it ships whenever a mark is
// read, so this only brings in what was read before: run it once per region
// right after the migration and the deploy. Resumable like the marks board's
// own backfill, it prints the cursor to pass back as `--from`, and re-running
// from the start is safe (it writes the same rows).
import { numberArg, regionArgs } from "./args";
import { RegionCapability } from "@unicum.gg/shared";
import { backfillMarkHolders } from "@unicum.gg/core/players/mark-holders-backfill";

async function main(): Promise<void> {
  const regions = regionArgs(RegionCapability.Players);
  const from = numberArg("--from");
  const limit = numberArg("--limit");
  // A cursor is a position in ONE region's `players.id` sequence.
  if (from !== undefined && regions.length > 1) {
    console.error(
      "--from names a position in one region's players.id sequence: pass the " +
        "region too, e.g. `backfill-mark-holders eu --from 420000`.",
    );
    process.exit(1);
  }

  const start = Date.now();
  for (const region of regions) {
    const at = Date.now();
    const result = await backfillMarkHolders(region, {
      from,
      limit,
      onProgress: ({ cursor, examined, written }) => {
        process.stdout.write(
          `[backfill-mark-holders-${region}] at ${cursor}: ${examined} examined, ` +
            `${written} holder rows written\n`,
        );
      },
    });
    console.log(
      `[backfill-mark-holders-${region}] done in ` +
        `${Math.round((Date.now() - at) / 1000)}s: ${result.examined} examined, ` +
        `${result.written} holder rows written, resume with --from ${result.cursor}`,
    );
  }
  console.log(
    `backfill-mark-holders: finished in ${Math.round((Date.now() - start) / 1000)}s`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("[backfill-mark-holders] failed:", err);
  process.exit(1);
});
