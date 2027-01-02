import type { PlayerSkill } from "@unicum.gg/shared/wot/competitive-rating";
import { TournamentTeamStatus } from "@unicum.gg/wargaming";
import type { RatingHooks } from "./compute";
import { forecastTournament, type StoredSkill } from "./forecast-model";
import type { RatedMatch, RatingHistory } from "./history-rows";

const DAY_MS = 86_400_000;

/** How far back the published track record reaches. */
export const TRACK_RECORD_DAYS = 365;

/**
 * One decided tie as the forecast called it before its tournament began, and
 * how it went. The chance is the one the page would have printed: the skills
 * frozen just before the tournament's first match, through the same
 * `forecastTournament` the live page reads, so nothing the tournament itself
 * played reaches its own forecast.
 */
export type ForecastCall = {
  tournamentId: number;
  uuid: string;
  team1Chance: number;
  team1Won: boolean;
  /** Epoch ms the tie was played. */
  at: number;
};

/** Whether the side the forecast favoured won. Even odds count for team 1. */
export function calledRight(call: Pick<ForecastCall, "team1Chance" | "team1Won">): boolean {
  return call.team1Chance >= 0.5 === call.team1Won;
}

/**
 * The forecast every decided tie would have had, collected while the nightly
 * pass replays the history. Pass `hooks` to `computeRatings`, then read
 * `calls`: one replay serves both the boards and the record, so the record
 * scores the very model the boards publish.
 */
export function createForecastRecorder(history: RatingHistory): {
  hooks: RatingHooks;
  calls: ForecastCall[];
} {
  const byTournament = new Map<number, RatedMatch[]>();
  for (const m of history.matches) {
    const list = byTournament.get(m.tournamentId);
    if (list) list.push(m);
    else byTournament.set(m.tournamentId, [m]);
  }
  const rosterOf = (teamId: number) => [
    ...new Set(history.teams.get(teamId)!.players.map((p) => p.accountId)),
  ];

  const calls: ForecastCall[] = [];
  const beforeTournament = (
    tournamentId: number,
    at: number,
    skills: ReadonlyMap<number, Readonly<PlayerSkill>>,
  ) => {
    const matches = byTournament.get(tournamentId) ?? [];
    const teamIds = [...new Set(matches.flatMap((m) => [m.team1, m.team2]))];
    const teams = teamIds.map((id) => ({
      id,
      status: TournamentTeamStatus.Confirmed,
      players: rosterOf(id).map((accountId) => ({ accountId })),
    }));
    const stored: StoredSkill[] = [];
    for (const accountId of new Set(teams.flatMap((t) => t.players.map((p) => p.accountId)))) {
      const s = skills.get(accountId);
      if (!s || s.matches === 0) continue;
      stored.push({
        accountId,
        mu: s.mu,
        s2: s.s2,
        lastMatchAt: new Date(s.lastAt),
        computedAt: new Date(at),
      });
    }
    const stages = [
      {
        groups: [
          {
            matches: matches.map((m) => ({
              uuid: m.uuid,
              team1Id: m.team1,
              team2Id: m.team2,
              winnerTeamId: null,
              winsTeam1: null,
              winsTeam2: null,
            })),
          },
        ],
      },
    ];
    const forecast = forecastTournament({ teams, stages }, stored, at);
    if (!forecast) return;
    const chances = new Map(forecast.matches.map((c) => [c.uuid, c.team1Chance]));
    for (const m of matches) {
      const team1Chance = chances.get(m.uuid);
      if (team1Chance === undefined) continue;
      calls.push({ tournamentId, uuid: m.uuid, team1Chance, team1Won: m.winner === m.team1, at: m.at });
    }
  };

  return { hooks: { beforeTournament }, calls };
}

/**
 * The stored calls grouped by the favourite's chance, a tenth wide (band 5 is
 * 50 to 60%, band 9 is 90% and up), as the track record's read aggregates them.
 */
export type TrackRecordRow = {
  band: number;
  matches: number;
  /** The favourite's chance summed over the band's matches. */
  chanceSum: number;
  /** Matches the favourite won. */
  favouriteWon: number;
};

/** One band of the calibration: what the forecast said, and what happened. */
export type CalibrationBand = {
  /** Lower bound of the favourite's chance, as a fraction. */
  from: number;
  to: number;
  matches: number;
  /** Mean chance given to the favourite. */
  predicted: number;
  /** Share of those matches the favourite won. */
  won: number;
};

export type ForecastTrackRecord = {
  since: Date;
  matches: number;
  /** Matches the favourite won, which is the share called right. */
  correct: number;
  bands: CalibrationBand[];
};

/** The favourite's chance band a call falls in, as the read's SQL computes it. */
export function chanceBand(team1Chance: number): number {
  return Math.min(9, Math.floor(Math.max(team1Chance, 1 - team1Chance) * 10));
}

/**
 * The published track record from the aggregated rows. Null below a handful of
 * matches, where a percentage would be a coin toss wearing a figure.
 */
export function foldTrackRecord(
  rows: readonly TrackRecordRow[],
  since: Date,
): ForecastTrackRecord | null {
  const matches = rows.reduce((n, r) => n + r.matches, 0);
  if (matches < TRACK_RECORD_MIN_MATCHES) return null;
  return {
    since,
    matches,
    correct: rows.reduce((n, r) => n + r.favouriteWon, 0),
    bands: rows
      .filter((r) => r.matches > 0)
      .sort((a, b) => a.band - b.band)
      .map((r) => ({
        from: r.band / 10,
        to: Math.min(1, (r.band + 1) / 10),
        matches: r.matches,
        predicted: r.chanceSum / r.matches,
        won: r.favouriteWon / r.matches,
      })),
  };
}

/** Below this many scored matches no record is published. */
export const TRACK_RECORD_MIN_MATCHES = 50;

/** Where the trailing window of the record starts. */
export function trackRecordSince(now: number): Date {
  return new Date(now - TRACK_RECORD_DAYS * DAY_MS);
}
