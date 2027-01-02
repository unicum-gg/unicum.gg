import { sql } from "drizzle-orm";
import {
  CompetitiveFormat,
  tournamentMatchesByRegion,
  tournamentStagesByRegion,
  tournamentTeamPlayersByRegion,
  tournamentTeamsByRegion,
  tournamentsByRegion,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { db } from "../../db";
import {
  buildRatingHistory,
  type RatingHistory,
  type RawRatedMatch,
  type RawRosterLine,
} from "./history-rows";

export type { RatedMatch, RatedTeam, RatingHistory } from "./history-rows";
export { isFormatTournament } from "./history-rows";

/**
 * Which tournaments a format covers. Onslaught is the `comp7` game mode; the
 * team size bound keeps out the handful of mislabelled 1v1 and 15v15 entries
 * the organisers have filed under it.
 */
export function formatFilter(format: CompetitiveFormat) {
  switch (format) {
    case CompetitiveFormat.Onslaught:
      return sql`'comp7' = ANY(t.game_modes) AND t.max_players_in_team BETWEEN 7 AND 10`;
  }
}

/**
 * Every decided match of a format with both rosters, read from our mirror
 * alone (no Wargaming call), plus the rosters themselves. EU Onslaught is
 * about 7,700 matches and 40,000 roster lines, so the whole history fits in
 * memory and the pass recomputes from scratch rather than incrementally, which
 * is what lets a corrected bracket or a re-attributed clan reach the board the
 * next night with nothing to migrate.
 */
export async function readRatingHistory(
  region: Region,
  format: CompetitiveFormat,
): Promise<RatingHistory> {
  const tournaments = tournamentsByRegion[region];
  const matches = tournamentMatchesByRegion[region];
  const stages = tournamentStagesByRegion[region];
  const teams = tournamentTeamsByRegion[region];
  const rosters = tournamentTeamPlayersByRegion[region];
  const where = formatFilter(format);

  const [matchRows, rosterRows] = await Promise.all([
    db.execute<RawRatedMatch>(sql`
      SELECT m.tournament_id::text AS tournament_id, m.uuid,
             (extract(epoch FROM coalesce(m.start_at, s.start_at, t.start_at)) * 1000)::bigint::text AS at,
             (extract(epoch FROM coalesce(s.start_at, t.start_at)) * 1000)::bigint::text AS stage_at,
             s.bracket_type, m.round, m.position,
             m.team_1_id::text AS team_1_id, m.team_2_id::text AS team_2_id,
             m.winner_team_id::text AS winner_team_id
      FROM ${matches} m
      JOIN ${tournaments} t ON t.id = m.tournament_id
      JOIN ${stages} s ON s.id = m.stage_id
      WHERE ${where}
        AND m.winner_team_id IS NOT NULL
        AND m.team_1_id IS NOT NULL AND m.team_2_id IS NOT NULL
        AND (m.wins_team_1 IS NOT NULL OR m.wins_team_2 IS NOT NULL)
    `),
    db.execute<RawRosterLine>(sql`
      SELECT p.team_id::text AS team_id, p.tournament_id::text AS tournament_id,
             tm.title, tm.clan_id::text AS clan_id,
             p.account_id::text AS account_id, p.nickname
      FROM ${rosters} p
      JOIN ${teams} tm ON tm.id = p.team_id
      JOIN ${tournaments} t ON t.id = p.tournament_id
      WHERE ${where}
    `),
  ]);

  return buildRatingHistory(matchRows, rosterRows);
}
