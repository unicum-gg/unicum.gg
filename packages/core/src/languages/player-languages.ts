import { eq, sql, type SQL } from "drizzle-orm";
import {
  LIFETIME_BOARD_MIN_BATTLES,
  playerClanHistoryByRegion,
  playerLanguagesByRegion,
  playerLanguagesState,
  playersByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { type Region } from "@unicum.gg/wargaming";
import { languageInferenceCtes } from "@unicum.gg/core/wargaming/wot/players/top/language-inference";
import { spokenLanguagesSql } from "./spoken";

/**
 * The accounts kept: the lifetime language board's own floor, since it is the
 * only reader today. Lowering it widens the table (and the full pass) to
 * whatever a future reader needs, with no other change.
 *
 * Read from shared rather than written again, because the board's partial
 * indexes carry the same figure in their predicate and a copy that drifted
 * would silently take the board back to a full table scan (see
 * `LIFETIME_BOARD_MIN_BATTLES`). Kept under this name for its own callers.
 */
export const PLAYER_LANGUAGES_MIN_BATTLES = LIFETIME_BOARD_MIN_BATTLES;

/**
 * Accounts per statement in the full pass. Measured on EU: 25,000 histories
 * infer in ~3s warm and ~20s cold, so a statement never holds its snapshot for
 * long and a redeploy mid-pass loses one batch. The whole pass over EU's
 * 895,000 rows took 26 minutes.
 */
const BATCH = 25000;

/**
 * How often everything is inferred again, and when. The incremental pass only
 * sees histories that were rewritten, while the current stint's weight grows
 * with time on its own: a player who has sat in a French clan for months slowly
 * stops being the German of the clan they left. That drift is slow, so a week
 * is enough, and the pass is held to the small hours (UTC) because 26 minutes
 * of reading a gigabyte of jsonb has no business landing on the evening peak.
 */
const FULL_PASS_EVERY_MS = 7 * 24 * 60 * 60 * 1000;
const FULL_PASS_HOURS_UTC = { from: 2, to: 5 };

export type PlayerLanguagesPass = {
  full: boolean;
  written: number;
  dropped: number;
};

/**
 * Bring `*_player_languages` up to date, once per top-players tick.
 *
 * A full pass that has started (or that has never finished) is carried on from
 * its cursor; a new one starts when the last is a week old and the hour is in
 * the night window; otherwise the pass is incremental: the histories written
 * since the newest one the table holds, plus every account with chosen
 * languages (a supporter's edit rewrites no history, and they are a handful).
 * The incremental watermark is read off the table itself.
 */
export async function refreshPlayerLanguages(
  region: Region,
  now: Date = new Date(),
): Promise<PlayerLanguagesPass> {
  const state = await readState(region);
  const running = state.fullPassCursor != null || state.fullPassAt == null;
  const hour = now.getUTCHours();
  const due =
    state.fullPassAt != null &&
    now.getTime() - state.fullPassAt.getTime() > FULL_PASS_EVERY_MS &&
    hour >= FULL_PASS_HOURS_UTC.from &&
    hour < FULL_PASS_HOURS_UTC.to;
  if (running || due) {
    return {
      full: true,
      ...(await fullPass(region, running ? (state.fullPassCursor ?? 0) : 0)),
    };
  }

  const table = playerLanguagesByRegion[region];
  const [mark] = (await db.execute(sql`
    SELECT max(history_fetched_at) AS watermark FROM ${table}
  `)) as unknown as Array<{ watermark: Date | string | null }>;
  const history = playerClanHistoryByRegion[region];
  const players = playersByRegion[region];
  // `>=` rather than `>`: two histories written in the same instant as the
  // watermark would otherwise be skipped until the next full pass.
  const since = mark?.watermark
    ? sql`h.fetched_at >= ${new Date(mark.watermark).toISOString()}::timestamptz`
    : sql`TRUE`;
  const accounts = sql`
    SELECT h.account_id
    FROM ${history} h
    INNER JOIN ${players} p ON p.account_id = h.account_id
    WHERE ${since}
      AND p.battles >= ${PLAYER_LANGUAGES_MIN_BATTLES}
    UNION
    SELECT account_id FROM (${spokenLanguagesSql(region)}) s
  `;
  return { full: false, ...(await writeAccounts(region, accounts)) };
}

/**
 * Whether the table can be read as complete: one full pass has finished. Until
 * then the boards built on it keep what they hold rather than shrinking to the
 * accounts the first pass has reached so far.
 */
export async function playerLanguagesReady(region: Region): Promise<boolean> {
  return (await readState(region)).fullPassAt != null;
}

async function readState(region: Region): Promise<{
  fullPassAt: Date | null;
  fullPassCursor: number | null;
}> {
  const [row] = await db
    .select({
      fullPassAt: playerLanguagesState.fullPassAt,
      fullPassCursor: playerLanguagesState.fullPassCursor,
    })
    .from(playerLanguagesState)
    .where(eq(playerLanguagesState.region, region));
  return {
    fullPassAt: row?.fullPassAt ?? null,
    fullPassCursor: row?.fullPassCursor ?? null,
  };
}

async function writeState(
  region: Region,
  values: { fullPassAt?: Date; fullPassCursor: number | null },
): Promise<void> {
  await db
    .insert(playerLanguagesState)
    .values({ region, ...values, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: playerLanguagesState.region,
      set: { ...values, updatedAt: new Date() },
    });
}

async function fullPass(
  region: Region,
  from: number,
): Promise<{ written: number; dropped: number }> {
  const history = playerClanHistoryByRegion[region];
  const players = playersByRegion[region];
  const eligible = sql`
    FROM ${history} h
    INNER JOIN ${players} p ON p.account_id = h.account_id
    WHERE p.battles >= ${PLAYER_LANGUAGES_MIN_BATTLES}
  `;
  let written = 0;
  let dropped = 0;
  let after = from;
  // Recorded before the first batch, so a pass that dies before finishing one
  // still reads as running and is resumed rather than skipped.
  await writeState(region, { fullPassCursor: after });
  for (;;) {
    // Keyset on the account id: the batch is the next BATCH eligible accounts,
    // named by the id range they span so the inference reads it as a range.
    const [range] = (await db.execute(sql`
      SELECT max(account_id) AS upto FROM (
        SELECT h.account_id ${eligible} AND h.account_id > ${after}
        ORDER BY h.account_id
        LIMIT ${BATCH}
      ) t
    `)) as unknown as Array<{ upto: string | number | null }>;
    if (range?.upto == null) break;
    const upto = Number(range.upto);
    const pass = await writeAccounts(
      region,
      sql`SELECT h.account_id ${eligible}
        AND h.account_id > ${after} AND h.account_id <= ${upto}`,
    );
    written += pass.written;
    dropped += pass.dropped;
    after = upto;
    await writeState(region, { fullPassCursor: after });
  }
  // The chosen languages of accounts with no history, which no range above
  // names. A few rows at most.
  const spoken = await writeAccounts(
    region,
    sql`SELECT account_id FROM (${spokenLanguagesSql(region)}) s`,
  );
  await writeState(region, { fullPassAt: new Date(), fullPassCursor: null });
  return {
    written: written + spoken.written,
    dropped: dropped + spoken.dropped,
  };
}

/**
 * Infer the languages of `accounts` and make the table say exactly that about
 * them: a row written for each account holding a language, the row of one that
 * no longer holds any removed. One statement, so a reader never sees half.
 */
async function writeAccounts(
  region: Region,
  accounts: SQL,
): Promise<{ written: number; dropped: number }> {
  const table = playerLanguagesByRegion[region];
  const history = playerClanHistoryByRegion[region];
  const rows = (await db.transaction(async (tx) => {
    // The compile overhead dwarfs a single execution of this shape (the same
    // call the board's inference has always made).
    await tx.execute(sql`SET LOCAL jit = off`);
    return tx.execute(sql`
      WITH ${languageInferenceCtes(region, accounts)},
      computed AS (
        SELECT l.account_id, l.languages, h.fetched_at
        FROM langs l
        LEFT JOIN ${history} h ON h.account_id = l.account_id
        WHERE cardinality(l.languages) > 0
      ),
      dropped AS (
        DELETE FROM ${table} t
        WHERE t.account_id IN (${accounts})
          AND NOT EXISTS (
            SELECT 1 FROM computed c WHERE c.account_id = t.account_id
          )
        RETURNING 1
      ),
      written AS (
        INSERT INTO ${table} (account_id, languages, history_fetched_at, computed_at)
        SELECT account_id, languages, fetched_at, now() FROM computed
        ON CONFLICT (account_id) DO UPDATE SET
          languages = EXCLUDED.languages,
          history_fetched_at = EXCLUDED.history_fetched_at,
          computed_at = EXCLUDED.computed_at
        RETURNING 1
      )
      SELECT
        (SELECT count(*) FROM written)::int AS written,
        (SELECT count(*) FROM dropped)::int AS dropped
    `);
  })) as unknown as Array<{ written: number; dropped: number }>;
  return { written: rows[0]?.written ?? 0, dropped: rows[0]?.dropped ?? 0 };
}
