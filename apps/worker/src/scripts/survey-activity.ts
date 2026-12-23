// Ask a realm when each account it holds last played, a hundred accounts to a
// request, and record it.
//
//   pnpm --filter @unicum.gg/worker survey-activity [eu|na|asia|cn] [--from ACCOUNT_ID] [--limit N]
//
// The cheap half of a player sweep, run on its own: `account/info` batches a
// hundred accounts to a request where the snapshot's `tanks/stats` does not
// batch at all, so this answers WHO is worth reading before any of that is
// spent. Written for China, where the sweep has been off since 2026-12-13 and
// 92% of the 752,441 accounts carry no `last_battle_at` at all, so every
// activity figure the realm publishes is measured over the 7.6% a reader
// happened to open.
//
// Deliberate rather than a cron, like `enumerate-clans` and for the same
// reason: it is one pass over a whole realm, it shares a 1 rps budget with that
// realm's clan rotation, and on a shared key it is refused far more often than
// it is answered, so it is paced and patient rather than fast. Resumable with
// no cursor to keep: `--from` is the account id the last progress line printed.
import { numberArg, regionArgs } from "./args";
import { RegionCapability } from "@unicum.gg/shared";
import { surveyAccountActivity } from "@unicum.gg/core/players/activity-survey";

async function main(): Promise<void> {
  const from = numberArg("--from");
  const limit = numberArg("--limit");
  const regions = regionArgs(RegionCapability.Players);
  // An account id belongs to one region's table, so resuming from one is only
  // meaningful for that region: applied to the others it would silently skip
  // every account below it there.
  if (from !== undefined && regions.length !== 1) {
    console.error("--from resumes one region: name it (eu, na, asia or cn).");
    process.exit(1);
  }
  for (const region of regions) {
    const started = Date.now();
    let lastLog = 0;
    const result = await surveyAccountActivity(region, {
      from,
      limit,
      onProgress: (p) => {
        if (Date.now() - lastLog < 10_000) return;
        lastLog = Date.now();
        console.log(
          `[survey-activity-${region}] up to id ${p.cursor}: ${p.asked} asked, ` +
            `${p.written} dated, ${p.active30d} played in 30d, ${p.refused} refusals`,
        );
      },
    });
    const seconds = (Date.now() - started) / 1000;
    // The accepted share is the figure this pass exists to produce as much as
    // the dates are: it is what says whether the realm can carry a sweep at
    // all, and it moves with the hour in Beijing, so it is reported per run
    // rather than looked up.
    const accepted = result.asked / BATCH_SIZE;
    console.log(
      `[survey-activity-${region}] done: ${result.asked} accounts in ` +
        `${seconds.toFixed(1)}s, ${result.written} dated, ` +
        `${result.active30d} played in 30d, ${result.refused} refusals over ` +
        `~${Math.round(accepted)} batches, resume at --from ${result.cursor}`,
    );
  }
}

/** Accounts per request, mirrored from the survey so the report can say how
 * many batches the refusals are counted against. */
const BATCH_SIZE = 100;

void main().then(() => process.exit(0));
