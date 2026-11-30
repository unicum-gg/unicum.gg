import { portalEventsByRegion } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { and, eq, gt, isNull, lt, notInArray, sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { titleKey } from "./article-slug";

type ReadRow = { path: string; startAt: Date; title: string };

/**
 * Supersede the entries Wargaming moved to another article. Rows are keyed on
 * the article, so a corrected link reads as a new entry beside the old one,
 * and both went out on Discord: the Festive Token Store of 2026 linked a 404
 * (`tankmas-festive-token-store-winter-2026`) for two days, then NA's widget
 * switched to `festive-token-store-winter-2026` on its first day, and a second
 * event and card pinged the role. An entry still open, missing from this read,
 * with the start and the title of one read under another article is that one.
 *
 * The new row takes over the old one's event and card when it has none, so the
 * event is rewritten (its link and banner changed) and the card edited, without
 * a second announcement.
 */
export async function supersedeRelinked(
  region: Region,
  rows: ReadRow[],
  seenAt: Date,
): Promise<void> {
  const table = portalEventsByRegion[region];
  const paths = [...new Set(rows.map((row) => row.path))];
  if (!paths.length) return;
  const missing = await db
    .select({
      path: table.path,
      startAt: table.startAt,
      title: table.title,
      discordEventId: table.discordEventId,
      discordMessageId: table.discordMessageId,
    })
    .from(table)
    .where(
      and(
        isNull(table.supersededAt),
        lt(table.lastSeenAt, seenAt),
        gt(table.endAt, seenAt),
        notInArray(table.path, paths),
      ),
    );
  for (const old of missing) {
    const successor = rows.find(
      (row) =>
        row.startAt.getTime() === old.startAt.getTime() &&
        titleKey(row.title) === titleKey(old.title),
    );
    if (!successor) continue;
    await db
      .update(table)
      .set({ supersededAt: seenAt })
      .where(and(eq(table.path, old.path), eq(table.startAt, old.startAt)));
    if (old.discordEventId === null && old.discordMessageId === null) continue;
    await db
      .update(table)
      .set({
        discordEventId: sql`coalesce(${table.discordEventId}, ${old.discordEventId})`,
        discordMessageId: sql`coalesce(${table.discordMessageId}, ${old.discordMessageId})`,
      })
      .where(and(eq(table.path, successor.path), eq(table.startAt, successor.startAt)));
  }
}
