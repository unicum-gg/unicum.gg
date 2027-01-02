import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Region } from "@unicum.gg/wargaming";
import {
  COMPETITIVE_MIN_MATCHES,
  decaySkill,
  displayRating,
  hasCompetitiveRating,
  newSkill,
  RATING_MU,
  RATING_SIGMA,
  rateMatch,
  ratingReliability,
  RatingReliability,
  recordMatch,
  seatWeight,
  skillOrdinal,
  teamStrength,
  winProbability,
  FORECAST_SHARPNESS,
  type PlayerSkill,
} from "./competitive-rating";

const DAY = 86_400_000;
const PRIOR_VAR = RATING_SIGMA * RATING_SIGMA;
const roster = (n: number, mu = RATING_MU): PlayerSkill[] =>
  Array.from({ length: n }, () => ({ ...newSkill(0), mu }));

describe("a new player", () => {
  test("starts at the prior, and the site prints the prior's floor as 1000", () => {
    const s = newSkill(0);
    assert.equal(s.mu, RATING_MU);
    assert.equal(s.s2, PRIOR_VAR);
    // mu - 3 sigma is exactly zero at the prior, which the scale pins to 1000.
    assert.equal(displayRating(skillOrdinal(s)), 1000);
  });

  test("forty points per unit of the conservative estimate", () => {
    assert.equal(displayRating(1), 1040);
    assert.equal(displayRating(-1), 960);
  });
});

describe("seatWeight", () => {
  test("a roster larger than the seven seats shares them", () => {
    assert.equal(seatWeight(10), 0.7);
    assert.equal(seatWeight(14), 0.5);
  });

  test("a roster of seven or fewer never weighs a player above one seat", () => {
    assert.equal(seatWeight(7), 1);
    assert.equal(seatWeight(5), 1);
  });

  test("an empty roster weighs nothing rather than dividing by zero", () => {
    assert.equal(seatWeight(0), 0);
  });
});

describe("decaySkill", () => {
  test("two idle years take a settled player back to the prior, and no further", () => {
    const s = { s2: 0, lastAt: 0 };
    decaySkill(s, 365 * DAY);
    assert.ok(Math.abs(s.s2 - PRIOR_VAR / 2) < 1e-9);
    const far = { s2: 0, lastAt: 0 };
    decaySkill(far, 5000 * DAY);
    assert.equal(far.s2, PRIOR_VAR);
  });

  test("an instant at or before the last match changes nothing", () => {
    const s = { s2: 3, lastAt: 10 * DAY };
    decaySkill(s, 10 * DAY);
    decaySkill(s, 5 * DAY);
    assert.equal(s.s2, 3);
  });
});

describe("rateMatch", () => {
  test("two identical rosters are a coin flip, and the result moves them symmetrically", () => {
    const a = roster(7);
    const b = roster(7);
    const p = rateMatch(a, b, true);
    assert.ok(Math.abs(p - 0.5) < 1e-12);
    assert.ok(a[0].mu > RATING_MU);
    assert.ok(b[0].mu < RATING_MU);
    assert.ok(Math.abs(a[0].mu - RATING_MU - (RATING_MU - b[0].mu)) < 1e-9);
  });

  test("a result makes the model more certain, never less", () => {
    const a = roster(7);
    const b = roster(7);
    rateMatch(a, b, false);
    assert.ok(a[0].s2 < PRIOR_VAR);
    assert.ok(b[0].s2 < PRIOR_VAR);
  });

  test("the stronger roster is the favourite, and an upset moves it further than a win", () => {
    const strong = () => roster(7, 30);
    const weak = () => roster(7, 20);
    const s1 = strong();
    const p = rateMatch(s1, weak(), true);
    assert.ok(p > 0.5);
    const gained = s1[0].mu - 30;
    const s2 = strong();
    rateMatch(s2, weak(), false);
    const lost = 30 - s2[0].mu;
    assert.ok(lost > gained);
  });

  test("a substitute on a ten-man roster moves less than a starter of a seven-man one", () => {
    const seven = roster(7);
    const ten = roster(10);
    rateMatch(seven, roster(7), true);
    rateMatch(ten, roster(7), true);
    assert.ok(seven[0].mu - RATING_MU > ten[0].mu - RATING_MU);
  });

  test("the chance it returns is the forecast's for the same rosters, before the sharpening", () => {
    const a = roster(8, 27);
    const b = roster(7, 24);
    const forecast = winProbability(teamStrength(a), teamStrength(b));
    const raw = rateMatch(a, b, true);
    const logit = Math.log(raw / (1 - raw));
    assert.ok(Math.abs(1 / (1 + Math.exp(-FORECAST_SHARPNESS * logit)) - forecast) < 1e-12);
  });
});

describe("winProbability", () => {
  test("the two sides' chances add up to one", () => {
    const a = teamStrength(roster(7, 28));
    const b = teamStrength(roster(9, 23));
    assert.ok(Math.abs(winProbability(a, b) + winProbability(b, a) - 1) < 1e-12);
  });

  test("two equal rosters stay at even odds", () => {
    const a = teamStrength(roster(7, 26));
    assert.ok(Math.abs(winProbability(a, a) - 0.5) < 1e-12);
  });

  test("the published chance is sharper than the model's, and keeps its favourite", () => {
    // Measured out of sample, the favourites won more often than the raw chance
    // said, so the forecast must sit further from even odds than the update.
    const a = roster(7, 28);
    const b = roster(7, 24);
    const published = winProbability(teamStrength(a), teamStrength(b));
    const raw = rateMatch(a.map((s) => ({ ...s })), b.map((s) => ({ ...s })), true);
    assert.ok(raw > 0.5);
    assert.ok(published > raw);
    assert.ok(published < 1);
  });
});

describe("recordMatch", () => {
  test("the peak only counts once the player is ranked", () => {
    const s = newSkill(0);
    for (let i = 1; i < COMPETITIVE_MIN_MATCHES; i++) recordMatch(s, true, i);
    assert.equal(s.peak, -Infinity);
    recordMatch(s, false, COMPETITIVE_MIN_MATCHES);
    assert.equal(s.peak, skillOrdinal(s));
    assert.equal(s.matches, COMPETITIVE_MIN_MATCHES);
    assert.equal(s.wins, COMPETITIVE_MIN_MATCHES - 1);
    assert.equal(s.lastAt, COMPETITIVE_MIN_MATCHES);
  });

  test("the peak never falls with a worse figure", () => {
    const s = { ...newSkill(0), matches: COMPETITIVE_MIN_MATCHES, peak: 5 };
    recordMatch(s, false, 1);
    assert.equal(s.peak, 5);
  });
});

describe("ratingReliability", () => {
  test("read from the match count, at 30 and 100", () => {
    assert.equal(ratingReliability(29), RatingReliability.Low);
    assert.equal(ratingReliability(30), RatingReliability.Medium);
    assert.equal(ratingReliability(99), RatingReliability.Medium);
    assert.equal(ratingReliability(100), RatingReliability.High);
  });
});

describe("hasCompetitiveRating", () => {
  test("published on EU and NA only, Asia's archive being too thin", () => {
    assert.equal(hasCompetitiveRating(Region.EU), true);
    assert.equal(hasCompetitiveRating(Region.NA), true);
    assert.equal(hasCompetitiveRating(Region.ASIA), false);
  });
});
