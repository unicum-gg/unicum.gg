import { portalMonthlyEventsByRegion } from "@unicum.gg/shared";
import { WargamingHttpError, type Region } from "@unicum.gg/wargaming";
import { and, desc, eq, gte, isNotNull, isNull, max, or, sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { wg } from "@unicum.gg/core/wargaming/client";
import { paced, readPastChallenge } from "./paced";

/**
 * How many articles one tick asks for per region. The first run after the
 * column appeared has the whole archive to ask about (about eighty links a
 * region), so it is spread over a few hours rather than holding the tick.
 */
export const ARTICLE_CHECKS_PER_TICK = 25;

/**
 * Whether an article answers: true, false on a 404, null when the portal could
 * not tell (the shield, a timeout), which is asked again next tick rather than
 * read as missing.
 */
export async function articleAnswers(region: Region, link: string): Promise<boolean | null> {
  try {
    await paced();
    await readPastChallenge(() => wg.region(region).portal.events.articleImage({ link }));
    return true;
  } catch (err) {
    if (err instanceof WargamingHttpError && err.status === 404) return false;
    console.warn(`[portal-monthly] ${region} article ${link}:`, err);
    return null;
  }
}

/**
 * Record whether the monthly entries' articles answer. The editors link
 * articles still in draft: the December 2026 article sent Winter Raid, the
 * Tankmas stream and the AMD Winter Invitational to 404s, on the calendar page
 * and on Discord. An article that answered once is never asked again; one that
 * did not is asked every tick while its entry is open, and the open entries go
 * first. Returns how many were asked.
 */
export async function checkMonthlyArticles(region: Region): Promise<number> {
  const table = portalMonthlyEventsByRegion[region];
  const today = new Date().toISOString().slice(0, 10);
  const last = max(table.endDate);
  const links = await db
    .select({ link: table.link })
    .from(table)
    .where(
      and(
        isNotNull(table.link),
        isNull(table.removedAt),
        or(isNull(table.articleAnswers), and(eq(table.articleAnswers, false), gte(table.endDate, today))),
      ),
    )
    .groupBy(table.link)
    .orderBy(desc(last), sql`${table.link}`)
    .limit(ARTICLE_CHECKS_PER_TICK);
  for (const { link } of links) {
    const answers = await articleAnswers(region, link!);
    if (answers === null) continue;
    await db.update(table).set({ articleAnswers: answers }).where(eq(table.link, link!));
  }
  return links.length;
}
