// Seed the tanks board from the tanks already stored in the snapshots.
//
//   pnpm --filter @unicum.gg/worker backfill-player-tanks [eu|na|asia|cn] \
//     [--from PLAYER_ID] [--min-battles N] [--limit N]
//
// The snapshot path writes `*_player_tanks` for every account it reads from
// now on, but an account that stopped playing is never read again, so without
// this pass the board would rank whoever played since the deploy. No Wargaming
// call: every tank an account has played already has a snapshot row.
//
// About 88s per thousand accounts on EU (disk-bound), so two days for the
// 1.9 million over the board's floor: run `--min-battles 30000` first (about
// ten hours) to put the top of the board in place, then the full pass.
//
// Deliberate, not a cron, and resumable: it prints the cursor to pass back as
// `--from`. Re-running from the start is safe (every write is an upsert).
import { numberArg, regionArgs } from "./args";
import { RegionCapability } from "@unicum.gg/shared";
import { backfillPlayerTanks } from "@unicum.gg/core/players/tank-counts-backfill";

async function main(): Promise<void> {
  const regions = regionArgs(RegionCapability.Players);
  const from = numberArg("--from");
  const limit = numberArg("--limit");
  const minBattles = numberArg("--min-battles");
  // A cursor is a position in ONE region's `players.id` sequence.
  if (from !== undefined && regions.length > 1) {
    console.error(
      "--from names a position in one region's players.id sequence: pass the " +
        "region too, e.g. `backfill-player-tanks eu --from 420000`.",
    );
    process.exit(1);
  }

  const start = Date.now();
  for (const region of regions) {
    const at = Date.now();
    const result = await backfillPlayerTanks(region, {
      from,
      minBattles,
      limit,
      onProgress: ({ cursor, examined, written }) => {
        process.stdout.write(
          `[backfill-player-tanks-${region}] at ${cursor}: ${examined} examined, ${written} written\n`,
        );
      },
    });
    console.log(
      `[backfill-player-tanks-${region}] done in ` +
        `${Math.round((Date.now() - at) / 1000)}s: ${result.examined} examined, ` +
        `${result.written} written, resume with --from ${result.cursor}`,
    );
  }
  console.log(
    `backfill-player-tanks: finished in ${Math.round((Date.now() - start) / 1000)}s`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("[backfill-player-tanks] failed:", err);
  process.exit(1);
});
