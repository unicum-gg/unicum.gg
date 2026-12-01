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

/** One decided match, in the order the rating has to see it. */
export type RatedMatch = {
  tournamentId: number;
  /** Epoch ms: the match's own start, else its stage's, else the tournament's. */
  at: number;
  team1: number;
  team2: number;
  winner: number;
};

/** A roster as the model reads it: who was on it, under which name and clan. */
export type RatedTeam = {
  tournamentId: number;
  title: string;
  clanId: number | null;
  players: { accountId: number; nickname: string }[];
};

export type RatingHistory = {
  matches: RatedMatch[];
  teams: Map<number, RatedTeam>;
};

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
 * The same test as `formatFilter`, on a tournament already in memory. Kept
 * beside it so the two cannot drift: a forecast must only ever be offered on
 * the tournaments the model was trained on.
 */
export function isFormatTournament(
  format: CompetitiveFormat,
  t: { gameModes: readonly string[]; maxPlayersInTeam: number },
): boolean {
  switch (format) {
    case CompetitiveFormat.Onslaught:
      return t.gameModes.includes("comp7") && t.maxPlayersInTeam >= 7 && t.maxPlayersInTeam <= 10;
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
    db.execute<{
      tournament_id: string;
      at: string;
      bracket_type: string;
      round: number;
      position: number;
      team_1_id: string;
      team_2_id: string;
      winner_team_id: string;
      stage_at: string;
    }>(sql`
      SELECT m.tournament_id::text AS tournament_id,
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
    db.execute<{
      team_id: string;
      tournament_id: string;
      title: string;
      clan_id: string | null;
      account_id: string;
      nickname: string;
    }>(sql`
      SELECT p.team_id::text AS team_id, p.tournament_id::text AS tournament_id,
             tm.title, tm.clan_id::text AS clan_id,
             p.account_id::text AS account_id, p.nickname
      FROM ${rosters} p
      JOIN ${teams} tm ON tm.id = p.team_id
      JOIN ${tournaments} t ON t.id = p.tournament_id
      WHERE ${where}
    `),
  ]);

  const teamMap = new Map<number, RatedTeam>();
  for (const r of rosterRows) {
    const id = Number(r.team_id);
    let team = teamMap.get(id);
    if (!team) {
      team = {
        tournamentId: Number(r.tournament_id),
        title: r.title,
        clanId: r.clan_id == null ? null : Number(r.clan_id),
        players: [],
      };
      teamMap.set(id, team);
    }
    team.players.push({ accountId: Number(r.account_id), nickname: r.nickname });
  }

  const ordered = matchRows
    .map((m) => ({
      tournamentId: Number(m.tournament_id),
      at: Number(m.at),
      stageAt: Number(m.stage_at),
      key: roundKey(m.bracket_type, m.round),
      position: m.position,
      team1: Number(m.team_1_id),
      team2: Number(m.team_2_id),
      winner: Number(m.winner_team_id),
    }))
    .filter((m) => teamMap.has(m.team1) && teamMap.has(m.team2))
    .sort(
      (a, b) =>
        a.at - b.at ||
        a.stageAt - b.stageAt ||
        a.tournamentId - b.tournamentId ||
        a.key - b.key ||
        a.position - b.position,
    );

  return {
    matches: ordered.map(({ tournamentId, at, team1, team2, winner }) => ({
      tournamentId,
      at,
      team1,
      team2,
      winner,
    })),
    teams: teamMap,
  };
}

/**
 * Matches sharing one instant still have an order. A knockout numbers its
 * rounds down to the final (1 the final, -1 the third-place match), so they are
 * played in descending order; a round robin numbers them up.
 */
function roundKey(bracketType: string, round: number): number {
  if (bracketType === "RR") return round;
  return round === -1 ? -1.5 : -round;
}
