import { sql } from "drizzle-orm";
import {
  DEFAULT_TANKS_BOARD_SORT,
  parseTanksBoardSort,
  playerTanksByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { cachedInRedis } from "@unicum.gg/core/redis";
import {
  getTanksBoard,
  tankTierCount,
  tanksBoardFrom,
  type TanksBoardRow,
} from "@unicum.gg/core/players/tanks-board";
import type { Region } from "@unicum.gg/wargaming";

const COUNT_TTL_S = 600;

/** One account's place on the tanks board, for the row at its foot. */
export type TanksBoardPosition = {
  row: TanksBoardRow | null;
  /** 1-based, ties sharing a place. */
  rank: number | null;
  ranked: number;
};

/**
 * Where one account stands on the tanks board, under the same sort, language
 * and floor as the board itself, however deep that is.
 *
 * The rank counts the accounts strictly ahead under the board's order (more
 * tanks in the sorted column, or as many and more in total), so ties past the
 * board's own tie-break share a place. Both counts are cached ten minutes on
 * the values they depend on, as on the marks board.
 */
export async function getTanksBoardPosition(
  region: Region,
  accountId: number,
  {
    sort = DEFAULT_TANKS_BOARD_SORT,
    language = null,
    strict = false,
  }: { sort?: string; language?: string | null; strict?: boolean },
): Promise<TanksBoardPosition> {
  const tanks = playerTanksByRegion[region];
  const [row] = await getTanksBoard(region, {
    sort,
    limit: 1,
    language,
    strict,
    accountId,
  });
  const tier = parseTanksBoardSort(sort) ?? null;
  const total = tanks.tanksTotal;
  const board = tanksBoardFrom(region, language, strict);
  const scope = `tanks-board:${region}:${tier ?? "total"}:${language ?? "all"}${strict ? "!" : ""}`;
  const ranked = await cachedInRedis(`${scope}:ranked`, COUNT_TTL_S, async () => {
    const [r] = (await db.execute(
      sql`SELECT COUNT(*)::int AS n ${board}`,
    )) as unknown as Array<{ n: number }>;
    return r?.n ?? 0;
  });
  if (!row) return { row: null, rank: null, ranked };
  const atTier = tier == null ? 0 : (row.tanks_by_tier[tier - 1] ?? 0);
  const ahead =
    tier == null
      ? sql`${total} > ${row.tanks}`
      : sql`(${tankTierCount(tanks.tanksByTier, tier)} > ${atTier}
          OR (${tankTierCount(tanks.tanksByTier, tier)} = ${atTier} AND ${total} > ${row.tanks}))`;
  const above = await cachedInRedis(
    `${scope}:above:${atTier}:${row.tanks}`,
    COUNT_TTL_S,
    async () => {
      const [r] = (await db.execute(
        sql`SELECT COUNT(*)::int AS n ${board} AND ${ahead}`,
      )) as unknown as Array<{ n: number }>;
      return r?.n ?? 0;
    },
  );
  return { row, rank: above + 1, ranked };
}
