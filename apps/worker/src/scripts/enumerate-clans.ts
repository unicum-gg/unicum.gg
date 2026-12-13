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
// is read, so a walk of a few hundred pages drops rows by construction.
//
// The gap is PERMANENT on every realm, which took measuring and is the opposite
// of what this comment used to claim. It said the discovery crons sweep it up
// within the day wherever the drain keeps pace, which was reasoning rather than
// a reading: nothing in those crons walks the id space, so they can only find a
// clan some roster or page view mentions. Measured 2026-12-13 as the share of
// each realm's id space we hold, per 10,000-wide window, median: China 9,999 of
// 10,000 against Europe 5,011, Asia 4,454 and North America 2,759. China is the
// enumerated one precisely because this script has only ever run there.
//
// What the unheld ids ARE was then settled by asking WG about 4,700 of them
// across 47 windows, rather than assumed. Two answers, both real: Europe's ids
// 500,080,000 to 500,129,999 and North America's 1,000,030,000 to 1,000,039,999
// answered 0 of 100, so fifty thousand and ten thousand ids were never issued
// and are not clans at all; everywhere else 96 to 100% of them answered. That is
// about 116,426 clans missing on Europe, 19,563 on North America and 7,252 on
// Asia. On China the seed had found 31,041 ids of roughly 40,800.
//
// Most of them are small, which is what the seed's ordering guarantees: it walks
// by descending member count, so what it drops is the tail by construction. Of
// 874 sampled, 73% are alive with a MEDIAN of one member, and only 6 hold 10 to
// 29 and 2 hold 30 or more. They are enumerated anyway, and `CLAN_CADENCE_MS` is
// what makes that affordable: a clan's first full read is scheduled off the
// member count this walk already learns, so a one-man clan waits a fortnight for
// a portal second a thirty-man clan gets within the day.
//
// Run it after `seed-clans` rather than instead of it: the seed walks by member
// count, so the clans a reader is likeliest to look up land first, and it is
// what gives this walk its anchor.
//
// It reports "found" and "named" apart, and the gap between them is not a
// failure. A clan WG answers for with `is_clan_disbanded` true and every other
// field empty, tag and name and leader alike, has no identity to write and is
// declined: measured on Asia, 2026-12-13, 297 found against 179 named, the 118
// being exactly those. The realm is confirming an id was issued to a clan that
// left nothing behind, which is worth knowing and is not worth a row.
//
// Resumable with no cursor to keep, because it asks only about what it does not
// know: a second run costs exactly what is still missing. Interruptible too,
// since each batch is written before the next is asked for.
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
      onProgress: ({ phase, cursor, asked, found, stored, failed }) => {
        // One line per twenty batches, so a walk of a few thousand requests
        // stays followable without a line per hundred ids.
        if (asked > 0 && asked % (100 * 20) === 0) {
          process.stdout.write(
            `[enumerate-clans-${region}] ${phase} at ${cursor}: ${asked} asked, ` +
              `${found} found, ${stored} named, ${failed} unread\n`,
          );
        }
      },
    });
    console.log(
      `[enumerate-clans-${region}] done in ${Math.round((Date.now() - at) / 1000)}s: ` +
        `${result.from} through ${result.through}, ${result.asked} ids asked about, ` +
        `${result.found} clans found, ${result.stored} of them named, ` +
        `${result.failed} unread` +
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
