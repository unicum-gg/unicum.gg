// Recover the clans a realm serves but does not fully list, by walking the id
// space instead of the listing.
//
//   pnpm --filter @unicum.gg/worker enumerate-clans [eu|na|asia|cn] \
//     [--from ID] [--to ID] [--limit N]
//
// `--limit` is per region and counts ids probed, not clans found. `--from` and
// `--to` need a region named, since an id is a position in one realm's
// sequence. With neither, the walk starts at the lowest id we know on the realm
// and ends five empty batches past the highest, which is the realm's own top.
//
// `seed-clans` queues everything `clans/list` publishes, and that is less than
// exists: the endpoint pages by offset over an ordering that moves while it is
// read, so a walk of a few hundred pages drops rows by construction. On China
// it had found 31,041 ids of roughly 40,800, and the clan-history spider was
// quietly patching the difference at about 90 an hour, four months for the rest,
// for 47% of the realm's request budget. Clan ids are sequential per realm, so
// the space can simply be asked for: 409 requests covers China end to end.
//
// Run it after `seed-clans` rather than instead of it. The seed walks by member
// count, so the clans a reader is likeliest to look up land first, and it gives
// this walk the anchor it needs.
//
// Interruptible and resumable: each batch queues before the next is asked for,
// a clan already held is skipped, and the cursor printed is where to resume.
import { numberArg, regionArgs } from "./args";
import { enumerateClanIdSpace } from "@unicum.gg/core/discovery/clan-id-space";
import { RegionCapability } from "@unicum.gg/shared";

async function main(): Promise<void> {
  const regions = regionArgs(RegionCapability.Clans);
  const from = numberArg("--from");
  const to = numberArg("--to");
  const limit = numberArg("--limit");
  // A cursor belongs to one realm: clan ids carry theirs in the leading digits
  // (Europe at 500,000,000, North America at 1,000,000,000, Asia at
  // 2,000,000,000, China from 1), so resuming with `--from` and no region named
  // would hand one realm's id to the others, where it is far past their top and
  // the walk would stop on the first five batches.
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
      onProgress: ({ cursor, scanned, live, pending, failed }) => {
        // One line per twenty batches, so a walk of several thousand requests
        // stays followable without a line per hundred ids.
        if (scanned % (100 * 20) === 0) {
          process.stdout.write(
            `[enumerate-clans-${region}] at ${cursor}: ${scanned} probed, ` +
              `${live} alive, ${pending} pending a fetch, ${failed} unread\n`,
          );
        }
      },
    });
    console.log(
      `[enumerate-clans-${region}] done in ${Math.round((Date.now() - at) / 1000)}s: ` +
        `${result.from} through ${result.through}, ${result.scanned} probed, ` +
        `${result.live} alive, ${result.absent} absent, ${result.pending} pending a fetch, ` +
        `${result.failed} unread`,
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
