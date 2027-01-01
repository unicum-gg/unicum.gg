// Read the Marks of Excellence of the accounts nobody has ever looked up.
//
//   pnpm --filter @unicum.gg/worker sweep-marks [eu|na|asia|cn] [--limit N] [--pause MS]
//
// The portal half of a player sweep, run on its own for a realm that does not
// carry `PlayerPortalSweep`. China is why it exists: its marks board can only
// rank an account somebody opened, which on 2026-12-30 was 92 rows against
// 50,892 accounts over the board's floor that have played in the last ninety
// days, and no cron there will ever read them. `backfill-player-marks` cannot
// stand in, since it folds marks an earlier read already stored and the realm
// has none.
//
// Deliberate rather than a cron, like `survey-activity` and `enumerate-clans`:
// it is one pass over a realm, it spends the portal second that realm's clan
// rotation is bound by, and it is paced rather than fast. It stands itself down
// if that rotation falls behind (see `STAND_DOWN_SHARE`), which is the half
// that was done by hand the two previous times a sweep was tried here.
//
// Resumable with no cursor: the claim is "accounts holding no marks row", and
// every account the portal answers for gets one, zero marks included. It waits
// out a database that stops answering rather than ending, and says how often it
// had to: the first run here died on one read timing out after 25,383 accounts.
import { numberArg, regionArgs } from "./args";
import { RegionCapability } from "@unicum.gg/shared";
import { sweepPlayerMarks } from "@unicum.gg/core/players/mark-sweep";

/** How many times the database had to be waited out, when it ever did. Left
 * off an untroubled pass rather than printed as a zero, so the line a reader
 * watches for hours stays the same width. */
const stalls = (recovered: number): string =>
  recovered > 0 ? `, ${recovered} stalls waited out` : "";

async function main(): Promise<void> {
  const limit = numberArg("--limit");
  const pauseMs = numberArg("--pause");
  const regions = regionArgs(RegionCapability.Players);

  for (const region of regions) {
    const started = Date.now();
    let lastLog = 0;
    const result = await sweepPlayerMarks(region, {
      limit,
      pauseMs,
      onProgress: (p) => {
        if (Date.now() - lastLog < 30_000) return;
        lastLog = Date.now();
        console.log(
          `[sweep-marks-${region}] ${p.read} read, ${p.refused} refused, ` +
            `${p.remaining} left${stalls(p.recovered)}`,
        );
      },
    });
    const seconds = (Date.now() - started) / 1000;
    console.log(
      `[sweep-marks-${region}] ${
        result.stoodDown ? "stood down on the clan rotation" : "done"
      } in ${seconds.toFixed(0)}s: ${result.read} read, ${result.refused} refused, ` +
        `${result.remaining} left${stalls(result.recovered)}`,
    );
  }
}

void main().then(() => process.exit(0));
