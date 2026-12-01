// Walk a realm's whole clan list and queue every clan we do not hold yet.
//
//   pnpm --filter @unicum.gg/worker seed-clans [eu|na|asia|cn] [--limit N]
//
// This is the first pass a newly served realm needs, and the only amorce that
// exists: the API publishes no account directory, so players are discovered
// from clan member lists, which means the clans have to be known first. The
// ordinary discovery cron walks the clans we already hold, so on a realm where
// we hold none it has nothing to walk and would never start.
//
// Queuing IS the progress, so the run is interruptible and resumable: a clan
// already queued or already held is skipped on the next pass, and what it
// costs to re-run is one list call per page rather than any clan work. It
// queues at priority 0, below a page view's 10, so seeding a realm never
// delays a reader waiting on a clan of their own.
//
// The queue is drained by `clan-refresh-cron-<region>` at the realm's own
// pace, so this script finishes long before the data lands: it is the cron
// that fetches each clan, and on a realm limited to about one request a
// second, 32,000 clans is a matter of hours rather than minutes.
import { regionArgs, numberArg } from "./args";
import { RegionCapability } from "@unicum.gg/shared";
import { discoverClans } from "@unicum.gg/core/discovery/clans";
import { wg } from "@unicum.gg/core/wargaming/client";
import { ClanListOrder } from "@unicum.gg/wargaming";

/** WG's own ceiling on `clans/list`. */
const PAGE_SIZE = 100;

async function seedRegion(region: string, limit?: number): Promise<void> {
  const started = Date.now();
  let pageNo = 1;
  let seen = 0;

  for (;;) {
    const page = await wg
      .region(region as Parameters<typeof wg.region>[0])
      .api.wot.clans.list({
        limit: PAGE_SIZE,
        pageNo,
        orderBy: ClanListOrder.MembersCountDesc,
        fields: ["clan_id"],
      });
    if (page.length === 0) break;

    const ids = page.map((c) => c.clan_id);
    await discoverClans(region as Parameters<typeof discoverClans>[0], ids);
    seen += ids.length;

    const elapsed = Math.round((Date.now() - started) / 1000);
    console.log(`[${region}] page ${pageNo}: ${seen} clans seen (${elapsed}s)`);

    if (page.length < PAGE_SIZE) break;
    if (limit !== undefined && seen >= limit) break;
    pageNo += 1;
  }

  console.log(
    `[${region}] done: ${seen} clans walked in ${Math.round((Date.now() - started) / 1000)}s`,
  );
}

async function main(): Promise<void> {
  const regions = regionArgs(RegionCapability.Clans);
  const limit = numberArg("--limit");
  for (const region of regions) await seedRegion(region, limit);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
