// Recover the clans a realm serves but does not fully list, by asking it about
// the ids we have never heard of.
//
//   pnpm --filter @unicum.gg/worker enumerate-clans [eu|na|asia|cn] \
//     [--from ID] [--to ID] [--limit N]
//
// `--limit` is per region and counts ids asked about. `--from` and `--to` need a
// region named, since an id is a position in one realm's sequence. With neither,
// it covers every id we do not know from the lowest we do, then walks upward
// past the highest until five batches in a row come back empty.
//
// `seed-clans` queues everything `wot/clans/list` publishes, and that is less
// than exists: the endpoint pages by offset over an ordering that moves while it
// is read, so a walk of a few hundred pages drops rows by construction. On the
// realms fed identically the discovery crons sweep the gap up within the day; on
// a realm whose drain takes days it is permanent. On China the seed had found
// 31,041 ids of roughly 40,800.
//
// Run it after `seed-clans` rather than instead of it: the seed walks by member
// count, so the clans a reader is likeliest to look up land first, and it is
// what gives this walk its anchor.
//
// Resumable with no cursor to keep, because it asks only about what it does not
// know: a second run costs exactly what is still missing. Interruptible too,
// since each batch queues before the next is asked for.
import { numberArg, regionArgs } from "./args";
import { enumerateClanIdSpace } from "@unicum.gg/core/discovery/clan-id-space";
import { RegionCapability } from "@unicum.gg/shared";

async function main(): Promise<void> {
  const regions = regionArgs(RegionCapability.Clans);
  const from = numberArg("--from");
  const to = numberArg("--to");
  const limit = numberArg("--limit");
  // A cursor belongs to one realm: clan ids carry theirs in the leading digits
  // (Europe from 500,000,000, North America from 1,000,000,000, Asia from
  // 2,000,000,000, China from 1), so resuming with `--from` and no region named
  // would hand one realm's id to the others, where it is past their top.
  if ((from !== undefined || to !== undefined) && regions.length > 1) {
    console.error(
      "--from/--to name a position in one realm's id space: pass the region too, " +
        "e.g. `enumerate-clans cn --from 31000`.",
    );
    process.exit(1);
  }

  const started = Date.now();
  for (const region of regions) {
    const at = Date.now();
    const result = await enumerateClanIdSpace(region, {
      from,
      to,
      limit,
      onProgress: ({ phase, cursor, asked, found, failed }) => {
        // One line per twenty batches, so a walk of a few thousand requests
        // stays followable without a line per hundred ids.
        if (asked > 0 && asked % (100 * 20) === 0) {
          process.stdout.write(
            `[enumerate-clans-${region}] ${phase} at ${cursor}: ${asked} asked, ` +
              `${found} found, ${failed} unread\n`,
          );
        }
      },
    });
    console.log(
      `[enumerate-clans-${region}] done in ${Math.round((Date.now() - at) / 1000)}s: ` +
        `${result.from} through ${result.through}, ${result.asked} ids asked about, ` +
        `${result.found} clans found, ${result.failed} unread` +
        (result.gaveUp
          ? `, GAVE UP after too many refusals in a row: re-run to finish`
          : ""),
    );
  }
  console.log(
    `enumerate-clans: finished in ${Math.round((Date.now() - started) / 1000)}s`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("[enumerate-clans] failed:", err);
  process.exit(1);
});
