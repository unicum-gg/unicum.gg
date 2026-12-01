import { and, count, eq, sql } from "drizzle-orm";
import {
  CompetitiveFormat,
  hasCompetitiveRating,
  tournamentClanRatingsByRegion,
  tournamentMatchesByRegion,
  tournamentPlayerRatingsByRegion,
  tournamentStagesByRegion,
  tournamentTeamPlayersByRegion,
  tournamentsByRegion,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { db } from "../../db";
import { formatFilter } from "./history";

export type PlayerCompetitiveStanding = {
  /** The published row, null while the player is not ranked. */
  board: {
    rating: number;
    rank: number;
    /** Players on the board, so a rank can be read as a share of it. */
    of: number;
    peak: number;
    matches: number;
    wins: number;
    computedAt: Date;
  } | null;
  /**
   * Decided matches of the format the player was on a roster for, and the
   * latest one. Read from the mirror when the player is unranked, which is
   * what lets the page say WHY (too few matches, or none recent).
   */
  matches: number;
  lastMatchAt: Date | null;
};

/**
 * Where one player stands on the tournament rating. Null where no rating is
 * published for the region, and for a player who never played a decided match
 * of the format, so a caller has nothing to render in either case.
 */
export async function readPlayerCompetitiveStanding(
  region: Region,
  accountId: number,
  format: CompetitiveFormat = CompetitiveFormat.Onslaught,
): Promise<PlayerCompetitiveStanding | null> {
  if (!hasCompetitiveRating(region)) return null;
  const t = tournamentPlayerRatingsByRegion[region];
  const [row] = await db
    .select({
      rating: t.rating,
      rank: t.rank,
      peak: t.peak,
      matches: t.matches,
      wins: t.wins,
      lastMatchAt: t.lastMatchAt,
      computedAt: t.computedAt,
      of: sql<number>`(SELECT count(*)::int FROM ${t} WHERE ${t.format} = ${format})`,
    })
    .from(t)
    .where(and(eq(t.format, format), eq(t.accountId, accountId)));
  if (row) {
    const { lastMatchAt, ...board } = row;
    return { board, matches: row.matches, lastMatchAt };
  }

  const played = await countPlayedMatches(region, accountId, format);
  if (played.matches === 0) return null;
  return { board: null, ...played };
}

/**
 * The same matches the nightly pass rates (decided, both rosters known), for
 * one account: through its roster lines, which the account index reaches
 * directly, so this is a few hundred rows for the busiest player.
 */
async function countPlayedMatches(
  region: Region,
  accountId: number,
  format: CompetitiveFormat,
): Promise<{ matches: number; lastMatchAt: Date | null }> {
  const tournaments = tournamentsByRegion[region];
  const matches = tournamentMatchesByRegion[region];
  const stages = tournamentStagesByRegion[region];
  const rosters = tournamentTeamPlayersByRegion[region];
  const [row] = await db.execute<{ matches: number; last_at: string | null }>(sql`
    SELECT count(*)::int AS matches,
           max(coalesce(m.start_at, s.start_at, t.start_at)) AS last_at
    FROM ${rosters} p
    JOIN ${tournaments} t ON t.id = p.tournament_id
    JOIN ${matches} m ON m.tournament_id = p.tournament_id
                     AND (m.team_1_id = p.team_id OR m.team_2_id = p.team_id)
    JOIN ${stages} s ON s.id = m.stage_id
    WHERE p.account_id = ${accountId}
      AND ${formatFilter(format)}
      AND m.winner_team_id IS NOT NULL
      AND m.team_1_id IS NOT NULL AND m.team_2_id IS NOT NULL
      AND (m.wins_team_1 IS NOT NULL OR m.wins_team_2 IS NOT NULL)
  `);
  return {
    matches: row?.matches ?? 0,
    lastMatchAt: row?.last_at ? new Date(row.last_at) : null,
  };
}

export type ClanCompetitiveStanding = {
  /** The published row, null while the clan is not ranked. */
  board: {
    rating: number;
    rank: number;
    of: number;
    lineup: { accountId: number; nickname: string; rating: number; rank: number }[];
    computedAt: Date;
  } | null;
  /** The clan's players on the player board, the lineup being its best. */
  rankedPlayers: number;
};

/**
 * Where one clan stands. Null where no rating is published for the region and
 * for a clan with no ranked player at all; a clan with a few but short of a
 * lineup gets its count, so the page can say how far it is.
 */
export async function readClanCompetitiveStanding(
  region: Region,
  clanId: number,
  format: CompetitiveFormat = CompetitiveFormat.Onslaught,
): Promise<ClanCompetitiveStanding | null> {
  if (!hasCompetitiveRating(region)) return null;
  const c = tournamentClanRatingsByRegion[region];
  const p = tournamentPlayerRatingsByRegion[region];
  const [[row], [ranked]] = await Promise.all([
    db
      .select({
        rating: c.rating,
        rank: c.rank,
        players: c.players,
        lineup: c.lineup,
        computedAt: c.computedAt,
        of: sql<number>`(SELECT count(*)::int FROM ${c} WHERE ${c.format} = ${format})`,
      })
      .from(c)
      .where(and(eq(c.format, format), eq(c.clanId, clanId))),
    db
      .select({ n: count() })
      .from(p)
      .where(and(eq(p.format, format), eq(p.clanId, clanId))),
  ]);
  const rankedPlayers = row?.players ?? ranked?.n ?? 0;
  if (!row && rankedPlayers === 0) return null;
  return {
    board: row
      ? {
          rating: row.rating,
          rank: row.rank,
          of: row.of,
          lineup: row.lineup.map((e) => ({
            accountId: e.accountId,
            nickname: e.nickname,
            rating: e.rating,
            rank: e.rank,
          })),
          computedAt: row.computedAt,
        }
      : null,
    rankedPlayers,
  };
}
