import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { computeRatings } from "./compute";
import {
  calledRight,
  chanceBand,
  createForecastRecorder,
  foldTrackRecord,
  TRACK_RECORD_MIN_MATCHES,
  trackRecordSince,
  type TrackRecordRow,
} from "./forecast-record";
import type { RatedMatch, RatedTeam, RatingHistory } from "./history-rows";

const DAY = 86_400_000;
const accounts = (from: number, n = 7) => Array.from({ length: n }, (_, i) => from + i);
const team = (tournamentId: number, ids: number[]): RatedTeam => ({
  tournamentId,
  title: "T",
  clanId: null,
  players: ids.map((accountId) => ({ accountId, nickname: `p${accountId}` })),
});

/**
 * Team A (accounts 100-106) beats team B (200-206) every time, over several
 * tournaments a day apart, each one a single tie between fresh team ids.
 */
function rivalry(tournaments: number, lastWinner: "A" | "B" = "A"): RatingHistory {
  const teams = new Map<number, RatedTeam>();
  const matches: RatedMatch[] = [];
  for (let i = 0; i < tournaments; i++) {
    const tid = 5000000000 + i;
    const a = 2 * i + 1;
    const b = 2 * i + 2;
    teams.set(a, team(tid, accounts(100)));
    teams.set(b, team(tid, accounts(200)));
    const aWins = i < tournaments - 1 || lastWinner === "A";
    matches.push({ tournamentId: tid, uuid: `t${i}`, at: (i + 1) * DAY, team1: a, team2: b, winner: aWins ? a : b });
  }
  return { matches, teams };
}

function record(history: RatingHistory) {
  const recorder = createForecastRecorder(history);
  computeRatings(history, history.matches.at(-1)!.at + DAY, recorder.hooks);
  return recorder.calls;
}

describe("createForecastRecorder", () => {
  test("the first tournament has no call: nobody on either roster was rated yet", () => {
    const calls = record(rivalry(3));
    assert.deepEqual(calls.map((c) => c.tournamentId), [5000000001, 5000000002]);
  });

  test("a tie is called from the skills before its tournament, never from its own result", () => {
    // The last tournament's upset must not reach its own forecast: A is still
    // the favourite, so the call is scored wrong.
    const calls = record(rivalry(4, "B"));
    const last = calls.at(-1)!;
    assert.equal(last.uuid, "t3");
    assert.ok(last.team1Chance > 0.5);
    assert.equal(last.team1Won, false);
    assert.equal(calledRight(last), false);
  });

  test("the favourite grows more certain as the rivalry repeats", () => {
    const calls = record(rivalry(6));
    for (let i = 1; i < calls.length; i++) assert.ok(calls[i].team1Chance > calls[i - 1].team1Chance);
    assert.ok(calls.every(calledRight));
  });

  test("a roster short of seven is never called, as on the live page", () => {
    const history = rivalry(3);
    history.teams.set(6, team(5000000002, accounts(200, 5)));
    assert.deepEqual(record(history).map((c) => c.uuid), ["t1"]);
  });

  test("the recorder does not change the boards the replay publishes", () => {
    const history = rivalry(5);
    const plain = computeRatings(history, 10 * DAY);
    const recorder = createForecastRecorder(history);
    assert.deepEqual(computeRatings(history, 10 * DAY, recorder.hooks), plain);
  });
});

describe("calledRight", () => {
  test("the side given more than half is the call; even odds count for team 1", () => {
    assert.equal(calledRight({ team1Chance: 0.7, team1Won: true }), true);
    assert.equal(calledRight({ team1Chance: 0.3, team1Won: false }), true);
    assert.equal(calledRight({ team1Chance: 0.3, team1Won: true }), false);
    assert.equal(calledRight({ team1Chance: 0.5, team1Won: true }), true);
  });
});

describe("chanceBand", () => {
  test("bands are a tenth of the favourite's chance, whichever side it is", () => {
    assert.equal(chanceBand(0.55), 5);
    assert.equal(chanceBand(0.45), 5);
    assert.equal(chanceBand(0.12), 8);
    assert.equal(chanceBand(0.5), 5);
  });

  test("certainty falls in the top band rather than a band of its own", () => {
    assert.equal(chanceBand(1), 9);
    assert.equal(chanceBand(0), 9);
  });
});

describe("foldTrackRecord", () => {
  const since = trackRecordSince(Date.UTC(2027, 0, 1));
  const row = (band: number, matches: number, predicted: number, won: number): TrackRecordRow => ({
    band,
    matches,
    chanceSum: predicted * matches,
    favouriteWon: won,
  });

  test("the share called right is the favourites that won, over every band", () => {
    const r = foldTrackRecord([row(7, 40, 0.75, 33), row(5, 60, 0.55, 35)], since)!;
    assert.equal(r.matches, 100);
    assert.equal(r.correct, 68);
    assert.equal(r.since, since);
  });

  test("bands come back in order, each with its mean chance and its win rate", () => {
    const r = foldTrackRecord([row(9, 30, 0.94, 29), row(6, 30, 0.65, 22)], since)!;
    assert.deepEqual(
      r.bands.map((b) => [b.from, b.to, b.matches]),
      [
        [0.6, 0.7, 30],
        [0.9, 1, 30],
      ],
    );
    assert.ok(Math.abs(r.bands[0].predicted - 0.65) < 1e-12);
    assert.ok(Math.abs(r.bands[1].won - 29 / 30) < 1e-12);
  });

  test("too few matches publish nothing rather than a coin toss wearing a figure", () => {
    assert.equal(foldTrackRecord([row(7, TRACK_RECORD_MIN_MATCHES - 1, 0.75, 30)], since), null);
    assert.notEqual(foldTrackRecord([row(7, TRACK_RECORD_MIN_MATCHES, 0.75, 30)], since), null);
  });

  test("the window is the trailing year", () => {
    assert.equal(trackRecordSince(Date.UTC(2027, 0, 1)).toISOString(), "2026-01-01T00:00:00.000Z");
  });
});
