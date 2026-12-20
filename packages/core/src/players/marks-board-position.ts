import { sql } from "drizzle-orm";
import {
  DEFAULT_MARKS_SORT,
  MARKS_MIN_BATTLES,
  parseMarksSort,
  playerMarksByRegion,
  playersByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { cachedInRedis } from "@unicum.gg/core/redis";
import {
  getMarksBoard,
  marksLanguageClause,
  tierCount,
  type MarksBoardRow,
} from "@unicum.gg/core/players/marks-board";
import type { Region } from "@unicum.gg/wargaming";

const COUNT_TTL_S = 600;

/** One account's place on the marks board, for the row it floats at its foot. */
export type MarksBoardPosition = {
  /** The account as a board row, null when it is not on this board. */
  row: MarksBoardRow | null;
  /** 1-based, ties sharing a place. */
  rank: number | null;
  /** Accounts the board ranks in all, the "of N". */
  ranked: number;
};

/**
 * Where one account stands on the Marks of Excellence board, under the same
 * sort, language and floor as the board itself (`getMarksBoard` reads the row,
 * with the board's own predicates), however far down that is.
 *
 * The rank counts the accounts strictly ahead under the board's ordering: more
 * guns in the sorted column, or as many and more in total, which is the board's
 * tie-break. Ties beyond that share a place, where the board itself would print
 * them in whatever order the scan reached them.
 *
 * Both counts are cached on the values they depend on, for ten minutes: the
 * board's population is ~180,000 accounts on EU, joined to the players table
 * for its deletion flag, 2 to 7 s a count measured, and it only moves by
 * whoever was looked up since.
 */
export async function getMarksBoardPosition(
  region: Region,
  accountId: number,
  {
    sort = DEFAULT_MARKS_SORT,
    language = null,
    strict = false,
  }: { sort?: string; language?: string | null; strict?: boolean },
): Promise<MarksBoardPosition> {
  const marks = playerMarksByRegion[region];
  const players = playersByRegion[region];
  const [row] = await getMarksBoard(region, {
    sort,
    limit: 1,
    language,
    strict,
    accountId,
  });
  const tier = parseMarksSort(sort) ?? null;
  const total = marks.marks3Total;
  const board = sql`
    FROM ${marks}
    INNER JOIN ${players} p ON p.account_id = ${marks.accountId}
    WHERE ${total} > 0
      AND ${marks.battles} >= ${MARKS_MIN_BATTLES}
      AND p.soft_deleted_at IS NULL
      ${marksLanguageClause(region, language, strict)}`;
  const scope = `marks-board:${region}:${tier ?? "total"}:${language ?? "all"}${strict ? "!" : ""}`;
  const ranked = await cachedInRedis(`${scope}:ranked`, COUNT_TTL_S, async () => {
    const [r] = (await db.execute(
      sql`SELECT COUNT(*)::int AS n ${board}`,
    )) as unknown as Array<{ n: number }>;
    return r?.n ?? 0;
  });
  if (!row) return { row: null, rank: null, ranked };
  const atTier = tier == null ? 0 : (row.marks3_by_tier[tier - 1] ?? 0);
  // Strictly ahead under the board's order.
  const ahead =
    tier == null
      ? sql`${total} > ${row.marks3}`
      : sql`(${tierCount(marks.marks3ByTier, tier)} > ${atTier}
          OR (${tierCount(marks.marks3ByTier, tier)} = ${atTier} AND ${total} > ${row.marks3}))`;
  const above = await cachedInRedis(
    `${scope}:above:${atTier}:${row.marks3}`,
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
