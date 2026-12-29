import { and, eq, gte, inArray } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { incrementUsage, utcDay } from "@unicum.gg/core/usage/record";
import { usageDaily, UsageMetric } from "@unicum.gg/shared";

/**
 * How many people followed a creator's vanity link, counted per day.
 *
 * It exists because a partnership is currently renewed on a feeling. The link
 * carries UTM parameters, which is the right thing for a web analytics tool to
 * read, and reading them has never once happened: the quota of the one we run
 * is spent, its figures are skewed by the scrapes we have taken, and the other
 * is behind a consent banner most readers never answer. So the one number every
 * partnership rests on is the one number nobody has. A counter at the redirect
 * cannot be skewed by any of that, because it counts the single event the whole
 * arrangement is about: somebody typed the creator's URL.
 *
 * It is deliberately not analytics. There is no visitor here, no session and no
 * identity, only a tally per slug and per day. That is what makes it something
 * we can keep without asking anybody's permission for it, and it is also all
 * the question needs: at the end of the month, did this cost more than it
 * brought.
 *
 * **This was a Redis counter and that is the one thing not to go back to.** The
 * reasoning for Redis was that the write sits on the hot path of a redirect, so
 * `INCR` is one round trip with no transaction and no connection taken from the
 * pool, and that losing a day of a tally loses an estimate rather than a record.
 * That trade was wrong on both halves. The instance runs `allkeys-lru` at a
 * 2 GiB ceiling, shared with the ISR cache and the Wargaming payloads, and a
 * tally is read once a month, so it is the least recently used key in the store
 * by construction: measured on 2026-12-29, the whole series was gone, 22,274
 * keys in the instance and not one `partner:hits:*`. And the figure had by then
 * stopped being an estimate, since it is what decides whether a creator's next
 * month is paid for. The file's own warning said where it belonged once that
 * happened, so it is here.
 *
 * It rides `usage_daily` rather than a table of its own, which is what that
 * table is for: day-by-day figures nobody else keeps, keyed by a metric that is
 * text precisely so a new one costs no migration. A partner's slug sits in
 * `key` exactly as a slash command's name does.
 */

/** The window a read covers, oldest first, today included. */
function windowDays(days: number): string[] {
  const now = Date.now();
  return Array.from({ length: days }, (_, i) =>
    utcDay(new Date(now - (days - 1 - i) * 864e5)),
  );
}

/**
 * Count one arrival on a creator's vanity URL.
 *
 * Fire-and-forget and fail-open, which is the whole contract and is unchanged
 * by the move to Postgres: the caller is a redirect that a person is waiting
 * on, so this must never delay it and must never be able to fail it. The write
 * is one upsert on a three-column primary key, it is never awaited, and a
 * database that is unreachable costs a click off a tally, which is still the
 * cheapest thing in the entire path. It is logged rather than swallowed now,
 * because a counter that silently stops counting is exactly the failure this
 * whole change is about.
 */
export function recordPartnerHit(slug: string): void {
  void incrementUsage(UsageMetric.PartnerHits, slug).catch((err: unknown) => {
    console.warn("[partners] recording a hit failed:", err);
  });
}

export type PartnerHitDay = { slug: string; day: string; hits: number };

/**
 * Read the daily tallies of the given slugs over the last `days` days, today
 * included, oldest first.
 *
 * A day nobody clicked on comes back as a zero rather than being absent: the
 * gaps are half of what the series says, and the caller should not have to
 * know which days it asked for. So the window is built here and the rows found
 * are laid onto it.
 */
export async function readPartnerHits(
  slugs: string[],
  days: number,
): Promise<PartnerHitDay[]> {
  if (slugs.length === 0 || days <= 0) return [];
  const window = windowDays(days);
  const rows = await db
    .select({
      day: usageDaily.day,
      slug: usageDaily.key,
      hits: usageDaily.value,
    })
    .from(usageDaily)
    .where(
      and(
        eq(usageDaily.metric, UsageMetric.PartnerHits),
        inArray(usageDaily.key, slugs),
        gte(usageDaily.day, window[0]),
      ),
    );
  const found = new Map(rows.map((r) => [`${r.slug}:${r.day}`, r.hits]));
  return slugs.flatMap((slug) =>
    window.map((day) => ({
      slug,
      day,
      hits: found.get(`${slug}:${day}`) ?? 0,
    })),
  );
}
