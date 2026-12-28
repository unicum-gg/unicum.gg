import { eq, sql } from "drizzle-orm";
import {
  clansByRegion,
  playerLanguagesByRegion,
  playerLanguagesState,
  playerRatingsByRegion,
  playersByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { type Region } from "@unicum.gg/wargaming";
import { PLAYER_LANGUAGES_MIN_BATTLES } from "@unicum.gg/core/languages/player-languages";

// Minimum battles to be ranked (matches LIFETIME_BOARD_MIN_BATTLES, which the
// board and its intro quote). Below this WNX is statistical noise. The
// languages table keeps exactly this population, so the two are one constant.
const MIN_BATTLES = PLAYER_LANGUAGES_MIN_BATTLES;

/**
 * A full sync reads every eligible account (about 20 seconds on EU) and is the
 * only one that removes the rows of accounts that left the pool, so it runs
 * once a night, and at any hour once it is two days late.
 */
const FULL_SYNC_EVERY_MS = 24 * 60 * 60 * 1000;
const FULL_SYNC_OVERDUE_MS = 2 * FULL_SYNC_EVERY_MS;
const FULL_SYNC_HOURS_UTC = { from: 2, to: 5 };
/** Read back past the last sync, for a write that committed just behind it. */
const SYNC_OVERLAP_MS = 10 * 60 * 1000;

export type PlayerRatingsSync = { full: boolean; changed: number; dropped: number };

/**
 * Bring the region's `player_ratings` in line with every account holding the
 * board's battle floor and at least one language, with the figures the
 * by-language board ranks by, so that board stays one indexed read per
 * (language, metric).
 *
 * It used to be cut from the union of the region's top 10,000 per metric,
 * because the languages were inferred here and inferring a million clan
 * histories an hour was out of the question. That made the language boards
 * neither complete nor consistent: a French player 23,000th on EU was absent
 * from a board of 454, while players with a lower WNX sat on the WNX board for
 * having entered the pool through their WN8 or their WTR. The languages now
 * come precomputed from `*_player_languages`, so the pool is simply everybody.
 *
 * Everybody is 895,000 rows on EU, and rewriting them took 70 seconds an hour
 * to change the twenty thousand the hour actually moved. So the hourly sync
 * reads only the accounts written since the last one (`last_seen_at`, bumped
 * by every write of a player row) and the ones whose languages moved, and
 * upserts a row only where something differs. A nightly full sync catches what
 * that misses: a renamed clan tag, an account that left the pool or lost its
 * last language. `computed_at` dates each row's last change, and the board
 * reads its freshness as the newest of them.
 */
export async function recomputePlayerRatings(
  region: Region,
  now: Date = new Date(),
): Promise<PlayerRatingsSync | null> {
  const players = playersByRegion[region];
  const clans = clansByRegion[region];
  const languages = playerLanguagesByRegion[region];
  const table = playerRatingsByRegion[region];

  const [state] = await db
    .select({
      fullPassAt: playerLanguagesState.fullPassAt,
      ratingsSyncedAt: playerLanguagesState.ratingsSyncedAt,
    })
    .from(playerLanguagesState)
    .where(eq(playerLanguagesState.region, region));
  // Until the languages table has been filled once, it holds only the accounts
  // the first pass has reached, and syncing against it would empty the boards
  // for the half hour that pass takes. Keep what the board holds.
  if (!state?.fullPassAt) return null;

  const synced = state.ratingsSyncedAt;
  const age = synced ? now.getTime() - synced.getTime() : Infinity;
  const hour = now.getUTCHours();
  const full =
    synced == null ||
    state.fullPassAt > synced ||
    age > FULL_SYNC_OVERDUE_MS ||
    (age > FULL_SYNC_EVERY_MS &&
      hour >= FULL_SYNC_HOURS_UTC.from &&
      hour < FULL_SYNC_HOURS_UTC.to);
  const since = synced
    ? new Date(synced.getTime() - SYNC_OVERLAP_MS).toISOString()
    : null;
  // The accounts worth reading again, each branch on its own index.
  const scope =
    full || since == null
      ? sql``
      : sql`AND l.account_id IN (
          SELECT account_id FROM ${players} WHERE last_seen_at >= ${since}::timestamptz
          UNION
          SELECT account_id FROM ${languages} WHERE computed_at >= ${since}::timestamptz
        )`;

  const [result] = (await db.transaction(async (tx) => {
    const dropped = full
      ? ((await tx.execute(sql`
          WITH gone AS (
            DELETE FROM ${table} r
            WHERE NOT EXISTS (
              SELECT 1
              FROM ${languages} l
              INNER JOIN ${players} p ON p.account_id = l.account_id
              WHERE l.account_id = r.account_id
                AND p.battles >= ${MIN_BATTLES}
                AND p.soft_deleted_at IS NULL
            )
            RETURNING 1
          )
          SELECT count(*)::int AS n FROM gone
        `)) as unknown as Array<{ n: number }>)[0]?.n ?? 0
      : 0;
    const written = (await tx.execute(sql`
      WITH written AS (
        INSERT INTO ${table} AS r (
          account_id, nickname, battles, winrate, wn7, wn8, wnx, pr, wtr,
          languages, clan_tag, clan_color, computed_at
        )
        SELECT p.account_id, p.nickname, p.battles, p.winrate,
          p."wn7", p."wn8", p."wnx", p."pr", p."wtr",
          l.languages, cl.tag, cl.color, now()
        FROM ${languages} l
        INNER JOIN ${players} p ON p.account_id = l.account_id
        LEFT JOIN ${clans} cl ON cl.id = p.clan_id
        WHERE p.battles >= ${MIN_BATTLES}
          AND p.soft_deleted_at IS NULL
          ${scope}
        ON CONFLICT (account_id) DO UPDATE SET
          nickname = EXCLUDED.nickname,
          battles = EXCLUDED.battles,
          winrate = EXCLUDED.winrate,
          wn7 = EXCLUDED.wn7,
          wn8 = EXCLUDED.wn8,
          wnx = EXCLUDED.wnx,
          pr = EXCLUDED.pr,
          wtr = EXCLUDED.wtr,
          languages = EXCLUDED.languages,
          clan_tag = EXCLUDED.clan_tag,
          clan_color = EXCLUDED.clan_color,
          computed_at = EXCLUDED.computed_at
        WHERE (r.nickname, r.battles, r.winrate, r.wn7, r.wn8, r.wnx, r.pr,
            r.wtr, r.languages, r.clan_tag, r.clan_color)
          IS DISTINCT FROM (EXCLUDED.nickname, EXCLUDED.battles,
            EXCLUDED.winrate, EXCLUDED.wn7, EXCLUDED.wn8, EXCLUDED.wnx,
            EXCLUDED.pr, EXCLUDED.wtr, EXCLUDED.languages, EXCLUDED.clan_tag,
            EXCLUDED.clan_color)
        RETURNING 1
      )
      SELECT count(*)::int AS n FROM written
    `)) as unknown as Array<{ n: number }>;
    // Stamped with the time the sync STARTED reading, so a write landing
    // during it is read again next time rather than skipped.
    await tx
      .update(playerLanguagesState)
      .set({ ratingsSyncedAt: now, updatedAt: new Date() })
      .where(eq(playerLanguagesState.region, region));
    return [{ changed: written[0]?.n ?? 0, dropped }];
  })) as Array<{ changed: number; dropped: number }>;

  return { full, changed: result.changed, dropped: result.dropped };
}
