import { CompetitiveFormat } from "@unicum.gg/shared/wot/competitive-rating";

/** One decided match, in the order the rating has to see it. */
export type RatedMatch = {
  tournamentId: number;
  /** The tie's id inside its tournament, which a forecast is keyed by. */
  uuid: string;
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

/** A decided match as Postgres answers it: bigints as text. */
export type RawRatedMatch = {
  tournament_id: string;
  uuid: string;
  at: string;
  stage_at: string;
  bracket_type: string;
  round: number;
  position: number;
  team_1_id: string;
  team_2_id: string;
  winner_team_id: string;
};

/** One roster line as Postgres answers it. */
export type RawRosterLine = {
  team_id: string;
  tournament_id: string;
  title: string;
  clan_id: string | null;
  account_id: string;
  nickname: string;
};

/**
 * The same test as `formatFilter`'s SQL, on a tournament already in memory.
 * Onslaught is the `comp7` game mode, and the team size bound keeps out the
 * handful of mislabelled 1v1 and 15v15 entries the organisers have filed under
 * it. A forecast must only ever be offered on the tournaments the model was
 * trained on, so the two are kept in step.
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
 * The rows read from the mirror folded into what the model replays: the
 * rosters by team, and the matches whose two rosters are both known, in the
 * order they were played.
 */
export function buildRatingHistory(
  matchRows: readonly RawRatedMatch[],
  rosterRows: readonly RawRosterLine[],
): RatingHistory {
  const teams = new Map<number, RatedTeam>();
  for (const r of rosterRows) {
    const id = Number(r.team_id);
    let team = teams.get(id);
    if (!team) {
      team = {
        tournamentId: Number(r.tournament_id),
        title: r.title,
        clanId: r.clan_id == null ? null : Number(r.clan_id),
        players: [],
      };
      teams.set(id, team);
    }
    team.players.push({ accountId: Number(r.account_id), nickname: r.nickname });
  }

  const ordered = matchRows
    .map((m) => ({
      tournamentId: Number(m.tournament_id),
      uuid: m.uuid,
      at: Number(m.at),
      stageAt: Number(m.stage_at),
      key: roundKey(m.bracket_type, m.round),
      position: m.position,
      team1: Number(m.team_1_id),
      team2: Number(m.team_2_id),
      winner: Number(m.winner_team_id),
    }))
    .filter((m) => teams.has(m.team1) && teams.has(m.team2))
    .sort(
      (a, b) =>
        a.at - b.at ||
        a.stageAt - b.stageAt ||
        a.tournamentId - b.tournamentId ||
        a.key - b.key ||
        a.position - b.position,
    );

  return {
    matches: ordered.map(({ tournamentId, uuid, at, team1, team2, winner }) => ({
      tournamentId,
      uuid,
      at,
      team1,
      team2,
      winner,
    })),
    teams,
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
