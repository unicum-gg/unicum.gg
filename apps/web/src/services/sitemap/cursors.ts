import { sql } from "drizzle-orm";
import {
  clansByRegion,
  playersByRegion,
  tournamentsByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import {
  type RegionCache,
  createRegionCache,
} from "@unicum.gg/core/lib/region-cache";
import type { Region } from "@unicum.gg/wargaming";
import { URLS_PER_SITEMAP } from "@/services/sitemap";

/** The entity streams the sitemap index pages. */
export enum SitemapStream {
  Players = "players",
  Clans = "clans",
  Tournaments = "tournaments",
}

/**
 * The first row id of each page of one region's stream, so a page is one
 * indexed range rather than a walk from the top of the table.
 *
 * `OFFSET n * 5000` is what these routes paged with, and it reads every row
 * before the page and throws them away: the last of EU's ~500 player files
 * walks 2.5 million rows to answer 5,000, so one crawl of the whole stream
 * reads 626 million rows to publish 2.5 million URLs. Measured over the 9.5
 * days to 2026-12-27, the player stream alone was 23,478 calls at **10.1
 * SECONDS** each, 66 core-hours of the database's 1,831, nearly every row of it
 * a random heap lookup evicting the pages the player pages need.
 *
 * Keyset instead: page N starts at the id this list holds, and a page is
 * `id >= start ORDER BY id LIMIT 5000`, which the primary key answers in one
 * range. The list is one index-only walk of the id column, held for an hour per
 * region, and its length is how many files the index advertises: the count and
 * the pages are then derived from one read and cannot disagree, where a
 * separate `COUNT(*)` and an `OFFSET` drift apart on every insert between them.
 *
 * Ids rather than arithmetic on `max(id)`, because the id space is far sparser
 * than the rows: EU holds 2.5 million players under ids reaching 216 million,
 * since every refused insert burns a sequence value.
 *
 * Each stream's filter is the one its route publishes with, and they have to
 * stay in step: a disbanded clan keeps an archive page that is deliberately not
 * submitted, and a tournament whose bracket has not been read renders empty.
 */
async function loadCursors(
  region: Region,
  stream: SitemapStream,
): Promise<number[]> {
  const source = {
    [SitemapStream.Players]: sql`${playersByRegion[region]}`,
    [SitemapStream.Clans]: sql`${clansByRegion[region]} WHERE is_disbanded = false`,
    [SitemapStream.Tournaments]: sql`${tournamentsByRegion[region]}
      WHERE detail_synced_at IS NOT NULL`,
  }[stream];
  const rows = (await db.execute(sql`
    SELECT id FROM (
      SELECT id, row_number() OVER (ORDER BY id) AS rn
      FROM ${source}
    ) z
    WHERE (rn - 1) % ${URLS_PER_SITEMAP} = 0
    ORDER BY id
  `)) as unknown as Array<{ id: string | number }>;
  return rows.map((r) => Number(r.id));
}

/** An hour, which is the index's own `revalidate`. The files themselves are
 * held by the CDN for a day, so a page that appears one cycle late loses
 * nothing and a crawl of the whole stream reads one consistent list. */
const CACHE_MS = 60 * 60 * 1000;

const caches: Record<SitemapStream, RegionCache<number[]>> = {
  [SitemapStream.Players]: createRegionCache(
    (region) => loadCursors(region, SitemapStream.Players),
    CACHE_MS,
  ),
  [SitemapStream.Clans]: createRegionCache(
    (region) => loadCursors(region, SitemapStream.Clans),
    CACHE_MS,
  ),
  [SitemapStream.Tournaments]: createRegionCache(
    (region) => loadCursors(region, SitemapStream.Tournaments),
    CACHE_MS,
  ),
};

/**
 * Where each page of one region's stream starts. Empty for a region that
 * serves none of it, which is also how the index emits no file for it.
 */
export function getSitemapCursors(
  region: Region,
  stream: SitemapStream,
): Promise<number[]> {
  return caches[stream].get(region);
}
