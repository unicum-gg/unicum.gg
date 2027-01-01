import {
  COMPETITIVE_SEATS,
  CompetitiveFormat,
  decaySkill,
  hasCompetitiveRating,
  newSkill,
  teamStrength,
  winProbability,
  type TeamStrength,
} from "@unicum.gg/shared/wot/competitive-rating";
import { TournamentStatus, TournamentTeamStatus, type Region } from "@unicum.gg/wargaming";
import { isFormatTournament } from "./history-rows";

const DAY_MS = 86_400_000;
/** `isArchived`'s week, in memory: past it a status will not move again. */
const SETTLED_AFTER_MS = 7 * DAY_MS;

/**
 * The statuses a result is still ahead in. `finished` is out with `complete`:
 * play is over there and only the paperwork is not, so the bracket already
 * holds the answer a forecast would guess at.
 */
const UNDECIDED = new Set<string>([
  TournamentStatus.Upcoming,
  TournamentStatus.RegistrationStarted,
  TournamentStatus.RegistrationFinished,
  TournamentStatus.Running,
]);

/** What the forecast reads off a tournament the endpoint has already loaded. */
export type ForecastInput = {
  status: string;
  endAt: Date;
  gameModes: readonly string[];
  maxPlayersInTeam: number;
  teams: { id: number; status: string; players: { accountId: number }[] }[];
  stages: {
    groups: {
      matches: {
        uuid: string;
        team1Id: number | null;
        team2Id: number | null;
        winnerTeamId: number | null;
        winsTeam1: number | null;
        winsTeam2: number | null;
      }[];
    }[];
  }[];
};

/** One rated account as the nightly pass stored it. */
export type StoredSkill = {
  accountId: number;
  mu: number;
  s2: number;
  lastMatchAt: Date;
  computedAt: Date;
};

export type TeamForecast = {
  teamId: number;
  /** The chance of beating an average team of this field. */
  chance: number;
  /** Roster accounts the model has rated, out of `players`. */
  known: number;
  players: number;
};

export type TournamentForecast = {
  /** When the skills behind it were computed (the nightly pass). */
  computedAt: Date;
  teams: TeamForecast[];
  /** The team 1 side's chance, for every tie still to be played whose two
   * sides are drawn. */
  matches: { uuid: string; team1Chance: number }[];
};

/**
 * Whether a tournament gets a forecast at all: only on the format the model is
 * trained on, only where a rating is published, and never on a settled
 * tournament, since a "forecast" of a result already known is hindsight
 * wearing the model's name. A status Wargaming abandoned more than a week
 * after the end counts as settled, as `isArchived` reads it.
 */
export function isForecastable(
  region: Region,
  tournament: Pick<ForecastInput, "status" | "endAt" | "gameModes" | "maxPlayersInTeam">,
  format: CompetitiveFormat,
  now: number,
): boolean {
  if (!hasCompetitiveRating(region)) return false;
  if (!isFormatTournament(format, tournament)) return false;
  return UNDECIDED.has(tournament.status) && tournament.endAt.getTime() >= now - SETTLED_AFTER_MS;
}

/** The accounts on a roster that holds anybody, which is what the read asks for. */
export function forecastAccounts(tournament: Pick<ForecastInput, "teams">): number[] {
  return [...new Set(tournament.teams.flatMap((t) => t.players.map((p) => p.accountId)))];
}

type Weighed = { strength: TeamStrength; known: number; players: number };

/**
 * Who the model favours, from the stored skills of the accounts on the
 * rosters: every team's chance against an average team of its field, and each
 * tie still to be played.
 *
 * Accounts the model has never seen stand at its prior, the same as a debut
 * does in the nightly pass, and every team says how much of its roster is
 * known so a reader can weigh the figure. A roster still short of seven is
 * left out, of the forecasts and of the field it is measured against. Skills
 * are decayed to now, so a player idle for a year weighs in with the
 * uncertainty that earned. Null when nobody on any roster has played a rated
 * match: every team would sit at the prior and read 50%, which says nothing.
 */
export function forecastTournament(
  tournament: Pick<ForecastInput, "teams" | "stages">,
  skills: readonly StoredSkill[],
  now: number,
): TournamentForecast | null {
  if (skills.length === 0) return null;
  const known = new Map(
    skills.map((r) => {
      const skill = { mu: r.mu, s2: r.s2, lastAt: r.lastMatchAt.getTime() };
      decaySkill(skill, now);
      return [r.accountId, skill];
    }),
  );
  const prior = newSkill(now);
  const computedAt = skills.reduce(
    (latest, r) => (r.computedAt > latest ? r.computedAt : latest),
    skills[0].computedAt,
  );

  const strengths = new Map<number, Weighed>();
  for (const team of tournament.teams) {
    // A roster can list an account twice; the nightly pass counts it once.
    const ids = [...new Set(team.players.map((p) => p.accountId))];
    // A roster still forming cannot be weighed. Counted as it stands it fields
    // two seats of seven (a two-man registration read as a 4% team), and padded
    // with the prior it is worse, since the prior sits above the players these
    // tournaments actually draw: the half-registered teams topped the field.
    if (ids.length < COMPETITIVE_SEATS) continue;
    strengths.set(team.id, {
      strength: teamStrength(ids.map((id) => known.get(id) ?? prior)),
      known: ids.filter((id) => known.has(id)).length,
      players: ids.length,
    });
  }

  return {
    computedAt,
    teams: forecastField(tournament.teams, strengths),
    matches: forecastMatches(tournament, strengths),
  };
}

/**
 * Each team against the field's average team. The field is the teams entered
 * in the bracket, as `teamRatingStandings` reads it, so a registration that
 * never made the minimum roster does not pull the average down; the whole
 * list stands in while nothing is confirmed yet.
 */
function forecastField(
  teams: ForecastInput["teams"],
  strengths: Map<number, Weighed>,
): TeamForecast[] {
  const entered = teams.filter(
    (t) => t.status === TournamentTeamStatus.Confirmed && strengths.has(t.id),
  );
  const field = (entered.length > 0 ? entered : teams.filter((t) => strengths.has(t.id))).map(
    (t) => strengths.get(t.id)!.strength,
  );
  if (field.length < 2) return [];
  const average: TeamStrength = {
    mu: field.reduce((sum, s) => sum + s.mu, 0) / field.length,
    s2: field.reduce((sum, s) => sum + s.s2, 0) / field.length,
  };
  return [...strengths.entries()].map(([teamId, s]) => ({
    teamId,
    chance: winProbability(s.strength, average),
    known: s.known,
    players: s.players,
  }));
}

/**
 * Every tie still to be played with both sides drawn. A tie with a winner or a
 * score is never forecast, even mid-series: the result is already partly in.
 */
function forecastMatches(
  tournament: Pick<ForecastInput, "stages">,
  strengths: Map<number, Weighed>,
): TournamentForecast["matches"] {
  const out: TournamentForecast["matches"] = [];
  for (const stage of tournament.stages) {
    for (const group of stage.groups) {
      for (const m of group.matches) {
        if (m.winnerTeamId !== null || m.winsTeam1 !== null || m.winsTeam2 !== null) continue;
        if (m.team1Id === null || m.team2Id === null) continue;
        const a = strengths.get(m.team1Id);
        const b = strengths.get(m.team2Id);
        if (!a || !b || a.known + b.known === 0) continue;
        out.push({ uuid: m.uuid, team1Chance: winProbability(a.strength, b.strength) });
      }
    }
  }
  return out;
}
