import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { applyCurrentNicknames, computeRatings } from "./compute";
import type { RatedMatch, RatedTeam, RatingHistory } from "./history-rows";

const DAY = 86_400_000;
const NOW = 1000 * DAY;

const accounts = (from: number, n = 7) => Array.from({ length: n }, (_, i) => from + i);

function team(accountIds: number[], clanId: number | null = null, title = "T"): RatedTeam {
  return {
    tournamentId: 5000000001,
    title,
    clanId,
    players: accountIds.map((accountId) => ({ accountId, nickname: `p${accountId}` })),
  };
}

/** `n` matches between teams 1 and 2, one a day ending `endsDaysAgo` before NOW. */
function series(
  teams: Record<number, RatedTeam>,
  n: number,
  winner: (i: number) => number = () => 1,
  endsDaysAgo = 1,
): RatingHistory {
  const matches: RatedMatch[] = Array.from({ length: n }, (_, i) => ({
    tournamentId: 5000000001,
    uuid: `m${i}`,
    at: NOW - (endsDaysAgo + n - 1 - i) * DAY,
    team1: 1,
    team2: 2,
    winner: winner(i),
  }));
  return { matches, teams: new Map(Object.entries(teams).map(([k, v]) => [Number(k), v])) };
}

describe("computeRatings: who is ranked", () => {
  test("a player is ranked from their tenth match, not before", () => {
    const teams = { 1: team(accounts(100)), 2: team(accounts(200)) };
    assert.equal(computeRatings(series(teams, 9), NOW).players.length, 0);
    assert.equal(computeRatings(series(teams, 10), NOW).players.length, 14);
  });

  test("a player idle for more than 180 days leaves the board", () => {
    const teams = { 1: team(accounts(100)), 2: team(accounts(200)) };
    assert.equal(computeRatings(series(teams, 10, undefined, 179), NOW).players.length, 14);
    assert.equal(computeRatings(series(teams, 10, undefined, 181), NOW).players.length, 0);
  });

  test("the side that keeps winning is ranked above the side that keeps losing", () => {
    const teams = { 1: team(accounts(100)), 2: team(accounts(200)) };
    const { players } = computeRatings(series(teams, 12), NOW);
    assert.deepEqual(
      players.slice(0, 7).map((p) => p.accountId).sort(),
      accounts(100),
    );
    assert.deepEqual(
      players.map((p) => p.rank),
      Array.from({ length: 14 }, (_, i) => i + 1),
    );
    assert.equal(players[0].wins, 12);
    assert.equal(players[13].wins, 0);
  });

  test("a peak never reads below the rating it is printed beside", () => {
    const teams = { 1: team(accounts(100)), 2: team(accounts(200)) };
    const { players } = computeRatings(series(teams, 20, (i) => (i < 10 ? 1 : 2)), NOW);
    for (const p of players) assert.ok(p.peak >= p.rating);
  });
});

describe("computeRatings: roster quirks", () => {
  test("an account listed twice on a roster plays each match once", () => {
    const teams = { 1: team([...accounts(100), 100]), 2: team(accounts(200)) };
    const { skills } = computeRatings(series(teams, 10), NOW);
    assert.equal(skills.find((s) => s.accountId === 100)?.matches, 10);
  });

  test("a match with the same account on both sides is skipped, not rated against itself", () => {
    const teams = { 1: team(accounts(100)), 2: team([...accounts(200, 6), 100]) };
    const { skills } = computeRatings(series(teams, 10), NOW);
    assert.equal(skills.length, 0);
  });
});

describe("computeRatings: the stored skills", () => {
  test("every account that played is kept, at its last match and not decayed to now", () => {
    const teams = { 1: team(accounts(100)), 2: team(accounts(200)) };
    const history = series(teams, 3, undefined, 30);
    const { skills, players } = computeRatings(history, NOW);
    assert.equal(players.length, 0);
    assert.equal(skills.length, 14);
    const last = history.matches[2].at;
    for (const s of skills) assert.equal(s.lastMatchAt.getTime(), last);
    // Decayed skills widen; the stored ones must be the settled figure, so a
    // reader that decays from lastMatchAt does not widen them twice.
    const again = computeRatings(history, NOW + 365 * DAY).skills;
    assert.deepEqual(
      again.map((s) => s.s2),
      skills.map((s) => s.s2),
    );
  });
});

describe("computeRatings: clans", () => {
  test("a player's clan is the one they played the most matches under", () => {
    const first = team(accounts(100), 1);
    const second = team(accounts(200), 9);
    const h = series({ 1: first, 2: second }, 10);
    // Two more matches for team 100's players, under another clan.
    h.teams.set(3, team(accounts(100), 2));
    h.teams.set(4, team(accounts(300)));
    for (let i = 0; i < 2; i++) {
      h.matches.push({ tournamentId: 5000000002, uuid: "x", at: NOW - DAY / 2, team1: 3, team2: 4, winner: 3 });
    }
    const p = computeRatings(h, NOW).players.find((x) => x.accountId === 100);
    assert.equal(p?.clanId, 1);
  });

  test("on a tie between two clans, the lower id", () => {
    const h = series({ 1: team(accounts(100), 7), 2: team(accounts(200)) }, 5);
    h.teams.set(3, team(accounts(100), 3));
    h.teams.set(4, team(accounts(300)));
    for (let i = 0; i < 5; i++) {
      h.matches.push({ tournamentId: 5000000002, uuid: "x", at: NOW - DAY / 2, team1: 3, team2: 4, winner: 3 });
    }
    const p = computeRatings(h, NOW).players.find((x) => x.accountId === 100);
    assert.equal(p?.clanId, 3);
  });

  test("a clan is ranked on its best seven, and needs seven ranked players", () => {
    const h = series({ 1: team(accounts(100, 8), 1), 2: team(accounts(200, 6), 2) }, 12);
    const { players, clans } = computeRatings(h, NOW);
    assert.equal(clans.length, 1);
    const [clan] = clans;
    assert.equal(clan.clanId, 1);
    assert.equal(clan.rank, 1);
    assert.equal(clan.players, 8);
    const best = players.filter((p) => p.clanId === 1).slice(0, 7);
    assert.deepEqual(clan.lineup.map((e) => e.accountId), best.map((p) => p.accountId));
    assert.equal(
      clan.rating,
      Math.round(best.reduce((sum, p) => sum + p.rating, 0) / 7),
    );
  });
});

describe("applyCurrentNicknames", () => {
  test("a renamed player is listed under their current name, in the board and the lineups", () => {
    const h = series({ 1: team(accounts(100), 1), 2: team(accounts(200)) }, 10);
    const { players, clans } = computeRatings(h, NOW);
    applyCurrentNicknames(players, clans, new Map([[100, "Renamed"]]));
    assert.equal(players.find((p) => p.accountId === 100)?.nickname, "Renamed");
    assert.equal(clans[0].lineup.find((e) => e.accountId === 100)?.nickname, "Renamed");
    // An account we do not track keeps its roster name.
    assert.equal(players.find((p) => p.accountId === 101)?.nickname, "p101");
  });
});

describe("computeRatings: the beforeTournament hook", () => {
  test("runs once per tournament, before its first match is rated", () => {
    const teams = { 1: team(accounts(100)), 2: team(accounts(200)) };
    const h = series(teams, 3);
    h.matches.push({ tournamentId: 5000000002, uuid: "y", at: NOW - DAY / 2, team1: 1, team2: 2, winner: 1 });
    const seen: [number, number][] = [];
    computeRatings(h, NOW, {
      beforeTournament: (tournamentId, _at, skills) => {
        seen.push([tournamentId, skills.get(100)?.matches ?? 0]);
      },
    });
    // The first tournament opens on an empty model, the second on its three
    // matches and nothing of its own.
    assert.deepEqual(seen, [
      [5000000001, 0],
      [5000000002, 3],
    ]);
  });
});
