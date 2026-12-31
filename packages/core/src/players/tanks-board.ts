import { inArray, sql } from "drizzle-orm";
import {
  clansByRegion,
  DEFAULT_TANKS_BOARD_SORT,
  parseTanksBoardSort,
  playerGarageByRegion,
  playerLanguagesByRegion,
  playersByRegion,
  type PlayerTanksTable,
  playerTanksByRegion,
  RatingMetric,
  TANKS_BOARD_MIN_BATTLES,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { recentBattlesSql, recentRatingSql } from "@unicum.gg/core/players/recent-rating";
import type { Region } from "@unicum.gg/wargaming";
import { cachedInRedis } from "@unicum.gg/core/redis";
import {
  garagesByAccount,
  tanksBoardCacheKey,
  type RawGarageRow,
  type RawTanksBoardRow,
  toTanksBoardRow,
  type TanksBoardRow,
} from "./tanks-board-rows";

export type { TanksBoardRow } from "./tanks-board-rows";

/**
 * The tanks board: who has played the most tanks.
 *
 * A read of `*_player_tanks`, which the snapshot path keeps current (see that
 * table). The total is an indexed column, so the default board is an index
 * scan that stops at its limit; a tier column is an array subscript and sorts.
 *
 * Languages come from `*_player_languages`, the inference the lifetime
 * language boards read, rather than from a pass of this board's own: an
 * account cannot then be French here and German there. That table holds the
 * accounts at its own battle floor (10,000), so a player below it ranks on the
 * board and appears in no language view, which the top of a tank count is
 * not short of anyway.
 */

/**
 * One tier out of the stored array, in SQL. Postgres subscripts from one, the
 * TypeScript reader (`tankCountAtTier`) from zero, so both go through a named
 * helper rather than being written by hand.
 */
export function tankTierCount(column: PlayerTanksTable["tanksByTier"], tier: number) {
  return sql<number>`COALESCE(${column}[${tier}], 0)`;
}

/** The language filter, `strict` meaning the inferred set is exactly it. */
export function tanksLanguageClause(language: string | null, strict: boolean) {
  if (!language) return sql``;
  return strict
    ? sql`AND l.languages = ARRAY[${language}]::text[]`
    : sql`AND ${language} = ANY(l.languages)`;
}

/** The board's population: every predicate a row has to meet to be ranked. */
export function tanksBoardFrom(
  region: Region,
  language: string | null,
  strict: boolean,
  /** Joins only the SELECT needs, which the counts leave out. */
  extraJoins = sql``,
) {
  const tanks = playerTanksByRegion[region];
  const players = playersByRegion[region];
  const languages = playerLanguagesByRegion[region];
  // The languages join is inner only when a language is asked for, so the
  // unfiltered board does not lose the accounts below that table's floor.
  const join = language ? sql`INNER JOIN` : sql`LEFT JOIN`;
  return sql`
    FROM ${tanks}
    INNER JOIN ${players} p ON p.account_id = ${tanks.accountId}
    ${join} ${languages} l ON l.account_id = ${tanks.accountId}
    ${extraJoins}
    WHERE ${tanks.tanksTotal} > 0
      AND ${tanks.battles} >= ${TANKS_BOARD_MIN_BATTLES}
      AND p.soft_deleted_at IS NULL
      ${tanksLanguageClause(language, strict)}`;
}

function orderBy(region: Region, sort: string) {
  const tanks = playerTanksByRegion[region];
  // An unparseable sort ranks by the total rather than erroring, as on the
  // marks board.
  const tier = parseTanksBoardSort(sort) ?? null;
  if (tier == null) return sql`${tanks.tanksTotal} DESC, ${tanks.accountId}`;
  // Ties on one tier are common, so the total breaks them and the account id
  // after it, or two identical requests could print two orders.
  return sql`${tankTierCount(tanks.tanksByTier, tier)} DESC, ${tanks.tanksTotal} DESC, ${tanks.accountId}`;
}

type TanksBoardQuery = {
  sort?: string;
  limit: number;
  language?: string | null;
  strict?: boolean;
  /** One account's row, if it is on this board (`getTanksBoardPosition`). */
  accountId?: number;
};

/** What the two statements answer, kept raw (and JSON-safe) so it can be held
 * in Redis and converted after. */
type TanksBoardRaw = { rows: RawTanksBoardRow[]; found: RawGarageRow[] };

/** How long one board is held: a tier sort is a sort of the whole table
 * (about 0.9s on 577,000 EU accounts, measured 2026-12-31), and the counts
 * move by whoever played since. */
const BOARD_TTL_S = 600;

/**
 * The board, held in Redis per sort, language and size so a header click pays
 * the sort once per ten minutes across every instance rather than once per
 * reader. One account's row (the reader's own position) is never cached: it
 * is keyed on a person and read once.
 */
export async function getTanksBoard(
  region: Region,
  query: TanksBoardQuery,
): Promise<TanksBoardRow[]> {
  const raw =
    query.accountId == null
      ? await cachedInRedis(tanksBoardCacheKey(region, query), BOARD_TTL_S, () =>
          readTanksBoardRaw(region, query),
        )
      : await readTanksBoardRaw(region, query);
  const garages = garagesByAccount(raw.found);
  return raw.rows.map((r) => toTanksBoardRow(r, garages));
}

/** The board straight from the database, uncached: what the perf suite counts. */
export async function readTanksBoard(
  region: Region,
  query: TanksBoardQuery,
): Promise<TanksBoardRow[]> {
  const raw = await readTanksBoardRaw(region, query);
  const garages = garagesByAccount(raw.found);
  return raw.rows.map((r) => toTanksBoardRow(r, garages));
}

async function readTanksBoardRaw(
  region: Region,
  {
    sort = DEFAULT_TANKS_BOARD_SORT,
    limit,
    language = null,
    strict = false,
    accountId,
  }: TanksBoardQuery,
): Promise<TanksBoardRaw> {
  const tanks = playerTanksByRegion[region];
  const clans = clansByRegion[region];
  const garage = playerGarageByRegion[region];
  const accountClause =
    accountId == null ? sql`` : sql`AND ${tanks.accountId} = ${accountId}`;

  const rows = (await db.execute(sql`
    SELECT
      p.account_id, p.nickname, p.battles, p.wn7, p.wn8, p.wnx, p.pr, p.wtr,
      ${recentRatingSql(RatingMetric.Wn7)} AS wn7_30d,
      ${recentRatingSql(RatingMetric.Wn8)} AS wn8_30d,
      ${recentRatingSql(RatingMetric.Wnx)} AS wnx_30d,
      ${recentBattlesSql()} AS battles_30d,
      c.tag AS clan_tag, c.color AS clan_color,
      ${tanks.tanksTotal} AS tanks,
      ${tanks.tanksByTier} AS tanks_by_tier,
      ${tanks.measuredAt} AS measured_at,
      l.languages
    ${tanksBoardFrom(
      region,
      language,
      strict,
      sql`LEFT JOIN ${clans} c ON c.id = p.clan_id`,
    )}
      ${accountClause}
    ORDER BY ${orderBy(region, sort)}
    LIMIT ${limit}
  `)) as unknown as RawTanksBoardRow[];

  // The verified garages of the rows kept, read after the limit by primary
  // key rather than joined into the ranking, which would count every
  // account's garage to sort a board that ranks on something else.
  const ids = rows.map((r) => Number(r.account_id));
  const found =
    ids.length === 0
      ? []
      : ((await db.execute(sql`
          SELECT ${garage.accountId} AS account_id,
            COUNT(DISTINCT ${garage.tankId})::int AS garage,
            MAX(${garage.verifiedAt}) AS verified_at
          FROM ${garage}
          WHERE ${inArray(garage.accountId, ids)}
          GROUP BY ${garage.accountId}
        `)) as unknown as RawGarageRow[]);
  return { rows, found };
}
