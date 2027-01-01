import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { CompetitiveFormat } from "@unicum.gg/shared/wot/competitive-rating";
import { Region, TournamentStatus, TournamentTeamStatus } from "@unicum.gg/wargaming";
import {
  forecastAccounts,
  forecastTournament,
  isForecastable,
  type ForecastInput,
  type StoredSkill,
} from "./forecast-model";

const DAY = 86_400_000;
const NOW = Date.UTC(2027, 0, 1);
const COMPUTED = new Date(NOW - DAY / 2);

const ids = (from: number, n = 7) => Array.from({ length: n }, (_, i) => from + i);
const team = (id: number, accounts: number[], status: string = TournamentTeamStatus.Confirmed) => ({
  id,
  status,
  players: accounts.map((accountId) => ({ accountId })),
});
const skills = (accounts: number[], mu: number, s2 = 4): StoredSkill[] =>
  accounts.map((accountId) => ({
    accountId,
    mu,
    s2,
    lastMatchAt: new Date(NOW - DAY),
    computedAt: COMPUTED,
  }));
const tie = (uuid: string, team1Id: number | null, team2Id: number | null, over = {}) => ({
  uuid,
  team1Id,
  team2Id,
  winnerTeamId: null,
  winsTeam1: null,
  winsTeam2: null,
  ...over,
});

const onslaught: Pick<ForecastInput, "status" | "endAt" | "gameModes" | "maxPlayersInTeam"> = {
  status: TournamentStatus.Running,
  endAt: new Date(NOW + DAY),
  gameModes: ["comp7"],
  maxPlayersInTeam: 10,
};

describe("isForecastable", () => {
  const f = (over: Partial<typeof onslaught> = {}, region = Region.EU) =>
    isForecastable(region, { ...onslaught, ...over }, CompetitiveFormat.Onslaught, NOW);

  test("a 7v7 Onslaught tournament still being played, on a published region", () => {
    assert.equal(f(), true);
    assert.equal(f({ status: TournamentStatus.Upcoming }), true);
    assert.equal(f({ status: TournamentStatus.RegistrationStarted }), true);
    assert.equal(f({ status: TournamentStatus.RegistrationFinished }), true);
  });

  test("never once play is over, finished included, since the bracket holds the answer", () => {
    assert.equal(f({ status: TournamentStatus.Finished }), false);
    assert.equal(f({ status: TournamentStatus.Complete }), false);
  });

  test("a status Wargaming abandoned more than a week after the end counts as settled", () => {
    assert.equal(f({ endAt: new Date(NOW - 6 * DAY) }), true);
    assert.equal(f({ endAt: new Date(NOW - 8 * DAY) }), false);
  });

  test("not on a format the model was not trained on, nor where no rating is published", () => {
    assert.equal(f({ gameModes: ["ctf"] }), false);
    assert.equal(f({ maxPlayersInTeam: 15 }), false);
    assert.equal(f({}, Region.ASIA), false);
  });
});

describe("forecastAccounts", () => {
  test("every rostered account, once", () => {
    const accounts = forecastAccounts({ teams: [team(1, [1, 2, 2]), team(2, [2, 3]), team(3, [])] });
    assert.deepEqual(accounts, [1, 2, 3]);
  });
});

describe("forecastTournament", () => {
  test("nothing to say when nobody on any roster has a rated match", () => {
    const t = { teams: [team(1, ids(100)), team(2, ids(200))], stages: [] };
    assert.equal(forecastTournament(t, [], NOW), null);
  });

  test("the stronger roster is favoured against the field, and says how much of it is known", () => {
    const t = { teams: [team(1, ids(100)), team(2, ids(200)), team(3, ids(300))], stages: [] };
    const result = forecastTournament(
      t,
      [...skills(ids(100), 32), ...skills(ids(200), 25), ...skills(ids(300, 3), 20)],
      NOW,
    )!;
    assert.equal(result.computedAt, COMPUTED);
    const byTeam = new Map(result.teams.map((f) => [f.teamId, f]));
    assert.ok(byTeam.get(1)!.chance > 0.5);
    assert.ok(byTeam.get(1)!.chance > byTeam.get(2)!.chance);
    assert.equal(byTeam.get(3)!.known, 3);
    assert.equal(byTeam.get(3)!.players, 7);
  });

  test("a roster still short of seven is left out of the forecast and of the field", () => {
    const t = { teams: [team(1, ids(100)), team(2, ids(200)), team(3, ids(300, 2))], stages: [] };
    const withShort = forecastTournament(
      t,
      [...skills(ids(100), 30), ...skills(ids(200), 20), ...skills(ids(300, 2), 5)],
      NOW,
    )!;
    const without = forecastTournament(
      { teams: t.teams.slice(0, 2), stages: [] },
      [...skills(ids(100), 30), ...skills(ids(200), 20)],
      NOW,
    )!;
    assert.deepEqual(withShort.teams.map((f) => f.teamId).sort(), [1, 2]);
    assert.deepEqual(withShort.teams, without.teams);
  });

  test("the field is the confirmed teams, a registration that never made it does not pull the average down", () => {
    const base = [team(1, ids(100)), team(2, ids(200))];
    const known = [...skills(ids(100), 28), ...skills(ids(200), 24), ...skills(ids(300), 5)];
    const confirmedOnly = forecastTournament({ teams: base, stages: [] }, known, NOW)!;
    const withRejected = forecastTournament(
      { teams: [...base, team(3, ids(300), "rejected")], stages: [] },
      known,
      NOW,
    )!;
    const chanceOf = (r: typeof confirmedOnly, id: number) => r.teams.find((f) => f.teamId === id)!.chance;
    assert.equal(chanceOf(withRejected, 1), chanceOf(confirmedOnly, 1));
  });

  test("with a single weighable team there is no field to measure it against", () => {
    const t = { teams: [team(1, ids(100)), team(2, ids(200, 3))], stages: [] };
    assert.deepEqual(forecastTournament(t, skills(ids(100), 30), NOW)!.teams, []);
  });

  test("a tie still to be played is forecast, the two sides' chances adding up", () => {
    const teams = [team(1, ids(100)), team(2, ids(200))];
    const known = [...skills(ids(100), 30), ...skills(ids(200), 22)];
    const forward = forecastTournament({ teams, stages: [{ groups: [{ matches: [tie("a", 1, 2)] }] }] }, known, NOW)!;
    const reverse = forecastTournament({ teams, stages: [{ groups: [{ matches: [tie("a", 2, 1)] }] }] }, known, NOW)!;
    assert.equal(forward.matches.length, 1);
    assert.ok(forward.matches[0].team1Chance > 0.5);
    assert.ok(Math.abs(forward.matches[0].team1Chance + reverse.matches[0].team1Chance - 1) < 1e-12);
  });

  test("a tie already won, already scored or not yet drawn is never forecast", () => {
    const teams = [team(1, ids(100)), team(2, ids(200))];
    const known = [...skills(ids(100), 30), ...skills(ids(200), 22)];
    const matches = [
      tie("won", 1, 2, { winnerTeamId: 1 }),
      tie("scored", 1, 2, { winsTeam1: 1 }),
      tie("undrawn", 1, null),
    ];
    const result = forecastTournament({ teams, stages: [{ groups: [{ matches }] }] }, known, NOW)!;
    assert.deepEqual(result.matches, []);
  });

  test("a tie between two rosters the model has never seen is not forecast", () => {
    const teams = [team(1, ids(100)), team(2, ids(200)), team(3, ids(300))];
    const result = forecastTournament(
      { teams, stages: [{ groups: [{ matches: [tie("a", 2, 3)] }] }] },
      skills(ids(100), 30),
      NOW,
    )!;
    assert.deepEqual(result.matches, []);
  });

  test("an idle player weighs in with the uncertainty the idle time earned", () => {
    const teams = [team(1, ids(100)), team(2, ids(200))];
    const stages = [{ groups: [{ matches: [tie("a", 1, 2)] }] }];
    const fresh = [...skills(ids(100), 30, 1), ...skills(ids(200), 22, 1)];
    const idle = fresh.map((s) => ({ ...s, lastMatchAt: new Date(NOW - 700 * DAY) }));
    const a = forecastTournament({ teams, stages }, fresh, NOW)!.matches[0].team1Chance;
    const b = forecastTournament({ teams, stages }, idle, NOW)!.matches[0].team1Chance;
    // Wider variance flattens the same gap in means towards a coin flip.
    assert.ok(b < a);
    assert.ok(b > 0.5);
  });
});
