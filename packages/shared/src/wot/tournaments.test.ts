import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { TournamentStatus } from "@unicum.gg/wargaming";
import {
  isTournamentLive,
  isTournamentOpen,
  TournamentShow,
  tournamentStatusesFor,
  tournamentTierMatches,
  tournamentTiers,
} from "./tournaments";

describe("tournamentStatusesFor", () => {
  test("Open is exactly what can still be entered or watched", () => {
    const open = tournamentStatusesFor(TournamentShow.Open);
    assert.deepEqual(open, [
      TournamentStatus.Upcoming,
      TournamentStatus.RegistrationStarted,
      TournamentStatus.RegistrationFinished,
      TournamentStatus.Running,
      TournamentStatus.Finished,
    ]);
  });

  test("Open and Completed partition the catalogue, with nothing in both", () => {
    // The two tabs are read as complementary by anyone counting rows, so a
    // status falling in neither would be a tournament no tab can reach and one
    // falling in both would be counted twice.
    const open = tournamentStatusesFor(TournamentShow.Open) ?? [];
    const completed = tournamentStatusesFor(TournamentShow.Completed) ?? [];
    const every = Object.values(TournamentStatus);
    assert.equal(open.length + completed.length, every.length);
    for (const status of every) {
      const inOpen = open.includes(status);
      const inCompleted = completed.includes(status);
      assert.equal(inOpen !== inCompleted, true, `${status} is in neither or both`);
    }
  });

  test("agrees with the predicates the board used to filter with", () => {
    // This replaced a browser-side `isTournamentOpen(s) || isTournamentLive(s)`,
    // and the whole point of moving it is that the two cannot drift.
    const open = tournamentStatusesFor(TournamentShow.Open) ?? [];
    for (const status of Object.values(TournamentStatus)) {
      assert.equal(
        open.includes(status),
        isTournamentOpen(status) || isTournamentLive(status),
        status,
      );
    }
  });

  test("All filters nothing", () => {
    assert.equal(tournamentStatusesFor(TournamentShow.All), null);
  });
});

describe("tournamentTiers", () => {
  test("expands a band into every tier it admits", () => {
    assert.deepEqual(tournamentTiers(8, 10), [8, 9, 10]);
  });

  test("reads a one-tier tournament from whichever end it stored", () => {
    assert.deepEqual(tournamentTiers(6, 6), [6]);
    assert.deepEqual(tournamentTiers(6, null), [6]);
    assert.deepEqual(tournamentTiers(null, 6), [6]);
  });

  test("reads a band stored backwards the way round it was meant", () => {
    assert.deepEqual(tournamentTiers(10, 8), [8, 9, 10]);
  });

  test("admits no tier at all when the tournament publishes none", () => {
    // Not every tier: a tournament we cannot place must not surface under a
    // chip a reader picked precisely to exclude it.
    assert.deepEqual(tournamentTiers(null, null), []);
  });
});

describe("tournamentTierMatches", () => {
  test("an empty selection is no filter", () => {
    assert.equal(tournamentTierMatches(8, 10, []), true);
    assert.equal(tournamentTierMatches(null, null, []), true);
  });

  test("a band matches on any tier inside it, not only its ends", () => {
    assert.equal(tournamentTierMatches(8, 10, [9]), true);
    assert.equal(tournamentTierMatches(8, 10, [7]), false);
    assert.equal(tournamentTierMatches(8, 10, [7, 10]), true);
  });

  test("a tournament with no band matches no selection", () => {
    assert.equal(tournamentTierMatches(null, null, [10]), false);
  });
});
