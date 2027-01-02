import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { CompetitiveFormat } from "@unicum.gg/shared/wot/competitive-rating";
import {
  buildRatingHistory,
  isFormatTournament,
  type RawRatedMatch,
  type RawRosterLine,
} from "./history-rows";

const line = (team: number, account: number, over: Partial<RawRosterLine> = {}): RawRosterLine => ({
  team_id: String(team),
  tournament_id: "5000000001",
  title: `Team ${team}`,
  clan_id: null,
  account_id: String(account),
  nickname: `p${account}`,
  ...over,
});

const match = (over: Partial<RawRatedMatch>): RawRatedMatch => ({
  tournament_id: "5000000001",
  uuid: "m1",
  at: "1000",
  stage_at: "1000",
  bracket_type: "SE",
  round: 1,
  position: 1,
  team_1_id: "1",
  team_2_id: "2",
  winner_team_id: "1",
  ...over,
});

describe("isFormatTournament", () => {
  const onslaught = (gameModes: string[], maxPlayersInTeam: number) =>
    isFormatTournament(CompetitiveFormat.Onslaught, { gameModes, maxPlayersInTeam });

  test("7v7 Onslaught is comp7 with seven to ten players a team", () => {
    assert.equal(onslaught(["comp7"], 7), true);
    assert.equal(onslaught(["comp7"], 10), true);
  });

  test("the mislabelled 1v1 and 15v15 entries filed under comp7 are left out", () => {
    assert.equal(onslaught(["comp7"], 1), false);
    assert.equal(onslaught(["comp7"], 15), false);
  });

  test("another mode at the same size is not Onslaught", () => {
    assert.equal(onslaught(["ctf"], 7), false);
  });
});

describe("buildRatingHistory", () => {
  test("rosters are grouped by team, bigints read as numbers, a null clan kept null", () => {
    const h = buildRatingHistory(
      [],
      [line(1, 10, { clan_id: "500012345" }), line(1, 11), line(2, 20)],
    );
    assert.deepEqual(h.teams.get(1), {
      tournamentId: 5000000001,
      title: "Team 1",
      clanId: 500012345,
      players: [
        { accountId: 10, nickname: "p10" },
        { accountId: 11, nickname: "p11" },
      ],
    });
    assert.equal(h.teams.get(2)?.clanId, null);
  });

  test("a match whose roster we never mirrored is dropped rather than rated half blind", () => {
    const h = buildRatingHistory(
      [match({ team_2_id: "3" })],
      [line(1, 10), line(2, 20)],
    );
    assert.deepEqual(h.matches, []);
  });

  test("matches are replayed in the order they were played", () => {
    const rosters = [line(1, 10), line(2, 20)];
    const h = buildRatingHistory(
      [
        match({ at: "3000", position: 1 }),
        match({ at: "1000", position: 9 }),
        match({ at: "2000", position: 5 }),
      ],
      rosters,
    );
    assert.deepEqual(
      h.matches.map((m) => m.at),
      [1000, 2000, 3000],
    );
  });

  test("a knockout sharing one instant plays its early rounds first, the third-place match before the final", () => {
    // Round numbers count down to the final (1), -1 being the third-place
    // match. Each match gets its own pair of teams so the order can be read.
    const rosters = [1, 2, 3, 4, 5, 6, 7, 8].map((t) => line(t, t * 10));
    const tie = (round: number, team: number) =>
      match({ round, team_1_id: String(team), team_2_id: String(team + 1), winner_team_id: String(team) });
    const order = buildRatingHistory(
      [tie(1, 1), tie(-1, 3), tie(2, 5), tie(3, 7)],
      rosters,
    ).matches.map((m) => m.team1);
    assert.deepEqual(order, [7, 5, 3, 1]);
  });

  test("a round robin sharing one instant plays its rounds upwards", () => {
    const rosters = [line(1, 10), line(2, 20)];
    const winners = buildRatingHistory(
      [
        match({ bracket_type: "RR", round: 3, winner_team_id: "2" }),
        match({ bracket_type: "RR", round: 1, winner_team_id: "1" }),
      ],
      rosters,
    ).matches.map((m) => m.winner);
    assert.deepEqual(winners, [1, 2]);
  });
});
