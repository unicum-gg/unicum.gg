import { sql } from "drizzle-orm";
import {
  playerGarageByRegion,
  playersByRegion,
  playerTanksByRegion,
  TANKS_BOARD_MIN_BATTLES,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { createRegionCache } from "@unicum.gg/core/lib/region-cache";
import { cachedInRedis } from "@unicum.gg/core/redis";
import { tanksBoardFrom } from "@unicum.gg/core/players/tanks-board";
import { reviveTanksCoverageDates } from "./tanks-board-rows";
import type { Region } from "@unicum.gg/wargaming";

export type TanksLanguageStats = {
  code: string;
  total: number;
  strict: number;
};

/**
 * What the board is drawn from, said rather than implied.
 *
 * `ranked` is the accounts the board ranks, `tracked` the accounts that clear
 * its battle floor at all, so the gap is the accounts whose tanks we have
 * never read. `verified` is how many accounts carry a verified garage, the
 * figure shown beside a row where it exists.
 */
export type TanksCoverage = {
  ranked: number;
  tracked: number;
  verified: number;
  newest: Date | null;
  oldest: Date | null;
};

export type TanksBoardMeta = {
  languages: TanksLanguageStats[];
  /**
   * The tiers the board has a column for, ascending: one through the highest
   * tier anybody ranked has driven. Read off the rows' longest tally rather
   * than kept as a list, so a tier the game gains becomes a column on its
   * own. Unlike the marks board no tier below the top can be empty, since a
   * player cannot reach tier X without driving the tiers under it.
   */
  tiers: number[];
  coverage: TanksCoverage;
};

/**
 * Held for an hour, in one read so the chips, the columns and the coverage
 * describe one instant: every number here is a population in the hundreds of
 * thousands moving by whoever played since, and two of them are scans of the
 * whole table.
 */
const META_TTL_MS = 60 * 60 * 1000;

const metaCache = createRegionCache(loadTanksBoardMeta, META_TTL_MS);

export function getTanksBoardMeta(region: Region): Promise<TanksBoardMeta> {
  return metaCache.get(region);
}

/**
 * Held in Redis under the in-process cache, so the cold read (the language
 * count is about 4s on EU's 577,000 ranked accounts, measured 2026-12-31, and
 * grows with the backfill) is paid once an hour across every instance and
 * every restart rather than once per process.
 */
async function loadTanksBoardMeta(region: Region): Promise<TanksBoardMeta> {
  const meta = await cachedInRedis(`tanks-board:meta:v1:${region}`, META_TTL_MS / 1000, async () => {
    const [languages, tiers, coverage] = await Promise.all([
      loadLanguageStats(region),
      loadTiers(region),
      loadCoverage(region),
    ]);
    return { languages, tiers, coverage };
  });
  return { ...meta, coverage: reviveTanksCoverageDates(meta.coverage) };
}

/** The language chips, counted over the very population the board ranks. */
async function loadLanguageStats(region: Region): Promise<TanksLanguageStats[]> {
  const rows = (await db.execute(sql`
    SELECT
      lang AS code,
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE array_length(l.languages, 1) = 1)::int AS strict
    ${tanksBoardFrom(
      region,
      null,
      false,
      sql`CROSS JOIN LATERAL unnest(l.languages) AS lang`,
    )}
    GROUP BY lang
    ORDER BY total DESC
  `)) as unknown as Array<TanksLanguageStats>;
  return rows.map((r) => ({ code: r.code, total: r.total, strict: r.strict }));
}

async function loadTiers(region: Region): Promise<number[]> {
  const tanks = playerTanksByRegion[region];
  const [row] = (await db.execute(sql`
    SELECT COALESCE(MAX(array_length(${tanks.tanksByTier}, 1)), 0)::int AS top
    FROM ${tanks}
    WHERE ${tanks.tanksTotal} > 0 AND ${tanks.battles} >= ${TANKS_BOARD_MIN_BATTLES}
  `)) as unknown as Array<{ top: number }>;
  return Array.from({ length: row?.top ?? 0 }, (_, i) => i + 1);
}

async function loadCoverage(region: Region): Promise<TanksCoverage> {
  const tanks = playerTanksByRegion[region];
  const players = playersByRegion[region];
  const garage = playerGarageByRegion[region];
  const [[row], [tracked], [verified]] = (await Promise.all([
    db.execute(sql`
      SELECT
        COUNT(*)::int AS ranked,
        MAX(${tanks.measuredAt}) AS newest,
        MIN(${tanks.measuredAt}) AS oldest
      FROM ${tanks}
      WHERE ${tanks.tanksTotal} > 0 AND ${tanks.battles} >= ${TANKS_BOARD_MIN_BATTLES}
    `),
    // The floor the board applies, not every row in the region, or a
    // thirty-battle account would read as a blind spot.
    db.execute(sql`
      SELECT COUNT(*)::int AS tracked
      FROM ${players} p
      WHERE p.battles >= ${TANKS_BOARD_MIN_BATTLES} AND p.soft_deleted_at IS NULL
    `),
    db.execute(sql`
      SELECT COUNT(DISTINCT ${garage.accountId})::int AS verified FROM ${garage}
    `),
  ])) as unknown as [
    Array<{ ranked: number; newest: Date | string | null; oldest: Date | string | null }>,
    Array<{ tracked: number }>,
    Array<{ verified: number }>,
  ];
  return {
    ranked: row?.ranked ?? 0,
    tracked: tracked?.tracked ?? 0,
    verified: verified?.verified ?? 0,
    newest: row?.newest ? new Date(row.newest) : null,
    oldest: row?.oldest ? new Date(row.oldest) : null,
  };
}
