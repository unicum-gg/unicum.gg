import { type Region } from "@unicum.gg/wargaming";
import { RegionCapability, regionsWith } from "@unicum.gg/shared";
import { scheduleCron } from "@unicum.gg/core/cron/scheduler";
import {
  findStaleMarkHolders,
  findUnreadMarkCandidates,
  refreshPlayerMarks,
} from "./mark-refresh";

/**
 * Every fifteen minutes, off the quarter hours the hourly recomputes sit on, so
 * a three-mark gun earned in the evening is on the board within the hour.
 */
const SCHEDULE = "4-59/15 * * * *";

/**
 * Reads per pass. Sequential and paced by the portal pool, which this shares
 * with the live refresh lane and the clan backfill, so a pass never holds more
 * than one request of it at a time. Steady state needs about ten a pass on EU
 * to keep the board current; whatever that leaves goes to accounts never read
 * (`findUnreadMarkCandidates`), so the board fills in on its own instead of
 * waiting for somebody to look each holder up. The board comes first, so a
 * backlog there pauses discovery rather than the other way round.
 */
const PER_PASS = 120;

export function startMarksRefreshCron(): void {
  // `PlayerPortalSweep` rather than `REGIONS`, which is what this looped over since
  // it was written and is the one thing the capability system exists to stop:
  // past the board's own published depth this reads accounts whose marks have
  // never been looked at, which is the sweep by definition, and it reads them
  // through the portal, one request at a time.
  //
  // That resource is what made it worth finding rather than merely incorrect.
  // Measured on China, 2026-12-02: a pass took between 205 and 460 seconds
  // there, four passes an hour, so about a third of the realm's portal second
  // went to accounts nobody had asked about, while the clan drain, which is
  // bound by that same portal, had 30,276 clans queued and was managing 42 an
  // hour. On a realm with a key of its own the two lists are identical and
  // nothing changes.
  //
  // The PORTAL half of the sweep specifically, which is the distinction that
  // took until 2026-12-13 to draw: this reads `portal/wot/profile`, so its
  // second is the one `clans.members` and `clans.events` need, where the
  // snapshot pipeline spends a different bucket entirely. Gated under one flag
  // with the pipeline, a realm could not run the job that fills its accounts
  // without also running the three that starve its clan rotation.
  for (const region of regionsWith(RegionCapability.PlayerPortalSweep)) {
    const name = `marks-refresh-cron-${region}`;
    if (scheduleCron(name, SCHEDULE, () => refreshStaleMarks(region))) {
      console.log(`[${name}] scheduled (${SCHEDULE})`);
    }
  }
}

async function refreshStaleMarks(region: Region): Promise<void> {
  const holders = await findStaleMarkHolders(region, PER_PASS);
  const unread = await findUnreadMarkCandidates(
    region,
    PER_PASS - holders.length,
  );
  if (holders.length + unread.length === 0) return;
  let read = 0;
  for (const holder of holders) {
    if (await refreshPlayerMarks(region, holder)) read += 1;
  }
  let discovered = 0;
  for (const candidate of unread) {
    if (await refreshPlayerMarks(region, candidate)) discovered += 1;
  }
  console.log(
    `[marks-refresh] ${region}: ${read}/${holders.length} board accounts re-read, ${discovered}/${unread.length} unread accounts discovered`,
  );
}
