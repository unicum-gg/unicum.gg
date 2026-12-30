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

export type TanksBoardRow = {
  account_id: number;
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  battles: number;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  pr: number | null;
  wtr: number | null;
  wn7_30d: number | null;
  wn8_30d: number | null;
  wnx_30d: number | null;
  battles_30d: number | null;
  /** Tanks played across every tier. */
  tanks: number;
  /** The per-tier tally, index `i` holding tier `i + 1`. */
  tanks_by_tier: number[];
  /**
   * Tanks the account HOLDS, from its verified garage (`*_player_garage`),
   * null for an account that never signed in nor ran the mod. Not what the
   * board ranks on: it exists for a few hundred accounts.
   */
  garage: number | null;
  /** The newest confirmation behind `garage`. */
  garage_verified_at: Date | null;
  /** When the tanks were read. */
  measured_at: Date;
  languages: string[];
};

type RawRow = Omit<
  TanksBoardRow,
  | "account_id"
  | "garage"
  | "garage_verified_at"
  | "measured_at"
  | "tanks_by_tier"
  | "languages"
> & {
  account_id: number | string;
  tanks_by_tier: number[] | null;
  measured_at: Date | string;
  languages: string[] | null;
};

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

export async function getTanksBoard(
  region: Region,
  {
    sort = DEFAULT_TANKS_BOARD_SORT,
    limit,
    language = null,
    strict = false,
    accountId,
  }: {
    sort?: string;
    limit: number;
    language?: string | null;
    strict?: boolean;
    /** One account's row, if it is on this board (`getTanksBoardPosition`). */
    accountId?: number;
  },
): Promise<TanksBoardRow[]> {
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
  `)) as unknown as RawRow[];

  // The verified garages of the rows kept, read after the limit by primary
  // key rather than joined into the ranking, which would count every
  // account's garage to sort a board that ranks on something else.
  const ids = rows.map((r) => Number(r.account_id));
  const garages = new Map<number, { garage: number; at: Date }>();
  if (ids.length > 0) {
    const found = (await db.execute(sql`
      SELECT ${garage.accountId} AS account_id,
        COUNT(DISTINCT ${garage.tankId})::int AS garage,
        MAX(${garage.verifiedAt}) AS verified_at
      FROM ${garage}
      WHERE ${inArray(garage.accountId, ids)}
      GROUP BY ${garage.accountId}
    `)) as unknown as Array<{
      account_id: number | string;
      garage: number;
      verified_at: Date | string;
    }>;
    for (const g of found) {
      garages.set(Number(g.account_id), {
        garage: g.garage,
        at: new Date(g.verified_at),
      });
    }
  }

  return rows.map((r) => {
    const id = Number(r.account_id);
    const g = garages.get(id);
    return {
      account_id: id,
      nickname: r.nickname,
      clan_tag: r.clan_tag,
      clan_color: r.clan_color,
      battles: r.battles,
      wn7: r.wn7 == null ? null : Number(r.wn7),
      wn8: r.wn8 == null ? null : Number(r.wn8),
      wnx: r.wnx == null ? null : Number(r.wnx),
      pr: r.pr == null ? null : Number(r.pr),
      wtr: r.wtr == null ? null : Number(r.wtr),
      wn7_30d: r.wn7_30d == null ? null : Number(r.wn7_30d),
      wn8_30d: r.wn8_30d == null ? null : Number(r.wn8_30d),
      wnx_30d: r.wnx_30d == null ? null : Number(r.wnx_30d),
      battles_30d: r.battles_30d,
      tanks: Number(r.tanks),
      tanks_by_tier: r.tanks_by_tier ?? [],
      garage: g?.garage ?? null,
      garage_verified_at: g?.at ?? null,
      measured_at: new Date(r.measured_at),
      languages: r.languages ?? [],
    };
  });
}
