import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { Transport } from "../../client/transport";
import { RateLimit } from "../../client/rate-limiter";
import { Region } from "../../region";
import type { RawStanding } from "./brackets";
import type { RawTournament } from "./catalog";
import { TournamentApiError, TournamentsResource } from "./resource";

type Call = { url: URL; opts: unknown };

/**
 * A transport that answers each `getJson` with the next queued body and keeps
 * a copy of every URL it was asked for, as it stood at the time of the call
 * (the resource mutates one URL object across pages).
 */
function fakeTransport(...bodies: unknown[]) {
  const calls: Call[] = [];
  const transport = {
    async getJson(url: URL, opts: unknown) {
      calls.push({ url: new URL(url), opts });
      if (bodies.length === 0) throw new Error(`unexpected request ${url}`);
      return bodies.shift();
    },
  } as unknown as Transport;
  return { transport, calls };
}

const NOT_FOUND = { status: "error", error_code: "NOT_FOUND", data: {} };

function rawTournament(overrides: Partial<RawTournament> = {}): RawTournament {
  return {
    id: 5000015153,
    start_at: 1_756_000_000,
    end_at: 1_756_010_000,
    teams_limit: 0,
    is_featured: false,
    extra_data: {
      allowed_vehicles_tier_from: 10,
      allowed_vehicles_tier_up_to: 10,
      game_mode: [{ code: "ctf", title: "Standard" }],
      realm: "eu",
      team_type: null,
    },
    translations: { lang: "en", title: "Cup", description: "" },
    summary: {
      status: { code: "complete", title: "Complete" },
      confirmed_teams: 8,
      min_players_in_team: 7,
      max_players_in_team: 10,
      registration_available_from: 0,
      registration_available_till: 0,
      matches_start_at: 0,
    },
    ...overrides,
  };
}

function standing(teamId: number): RawStanding {
  return {
    id: teamId,
    group_id: 1,
    team_id: teamId,
    position: teamId,
    seed_number: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    battle_played: 0,
    tie_break_wins: 0,
    tie_break_losses: 0,
  };
}

function standings(from: number, count: number): RawStanding[] {
  return Array.from({ length: count }, (_, i) => standing(from + i));
}

describe("TournamentsResource errors", () => {
  test("throws a typed NOT_FOUND for a missing tournament answered under a 200", async () => {
    const { transport } = fakeTransport(NOT_FOUND);
    const resource = new TournamentsResource(transport, Region.EU);
    await assert.rejects(resource.get({ tournamentId: 123 }), (err: unknown) => {
      assert.ok(err instanceof TournamentApiError);
      assert.equal(err.code, "NOT_FOUND");
      assert.equal(err.path, "/tmsis/api/v1/tournament/123/");
      return true;
    });
  });

  test("throws the same error from the status read, whose payload has no results", async () => {
    const { transport } = fakeTransport(NOT_FOUND);
    const resource = new TournamentsResource(transport, Region.EU);
    await assert.rejects(resource.status({ tournamentId: 7 }), (err: unknown) => {
      assert.ok(err instanceof TournamentApiError);
      assert.equal(err.code, "NOT_FOUND");
      assert.equal(err.path, "/tmsis/api/v1/tournament/7/status/");
      return true;
    });
  });

  test("throws from a paged list rather than returning the error as an empty page", async () => {
    const { transport } = fakeTransport(NOT_FOUND);
    const resource = new TournamentsResource(transport, Region.EU);
    await assert.rejects(
      resource.stages({ tournamentId: 9 }),
      (err: unknown) => err instanceof TournamentApiError && err.code === "NOT_FOUND",
    );
  });

  test("names an error reported without a code as unknown", async () => {
    const { transport } = fakeTransport({ status: "error", data: {} });
    const resource = new TournamentsResource(transport, Region.EU);
    await assert.rejects(
      resource.get({ tournamentId: 1 }),
      (err: unknown) => err instanceof TournamentApiError && err.code === "UNKNOWN",
    );
  });
});

describe("TournamentsResource dates", () => {
  test("reads a tournament never scheduled as having no dates rather than 1970", async () => {
    const { transport } = fakeTransport({
      status: "ok",
      data: { results: rawTournament({ start_at: 0, end_at: 0 }) },
    });
    const detail = await new TournamentsResource(transport, Region.EU).get({
      tournamentId: 5000015153,
    });
    assert.equal(detail.startAt, null);
    assert.equal(detail.endAt, null);
  });

  test("reads a scheduled tournament's bounds as seconds since the epoch", async () => {
    const { transport } = fakeTransport({
      status: "ok",
      data: { results: [rawTournament()], total_count: 1, page: 1 },
    });
    const page = await new TournamentsResource(transport, Region.EU).list();
    assert.equal(page.tournaments[0]!.startAt?.getTime(), 1_756_000_000_000);
    assert.equal(page.tournaments[0]!.endAt?.getTime(), 1_756_010_000_000);
  });

  test("takes the registration window from the registration entry when the summary says zero", async () => {
    const { transport } = fakeTransport({
      status: "ok",
      data: {
        results: rawTournament({
          registrations: [
            {
              type: "registration/event",
              available_from: 1_755_000_000,
              available_till: 1_755_900_000,
              registered_entities_limit: null,
            },
          ],
        }),
      },
    });
    const detail = await new TournamentsResource(transport, Region.EU).get({
      tournamentId: 5000015153,
    });
    assert.equal(detail.registrationFrom?.getTime(), 1_755_000_000_000);
    assert.equal(detail.registrationTill?.getTime(), 1_755_900_000_000);
  });
});

describe("TournamentsResource paging", () => {
  test("follows total_count past the first page, asking with page[number] and page[size]", async () => {
    const { transport, calls } = fakeTransport(
      { status: "ok", data: { results: standings(1, 100), total_count: 150 } },
      { status: "ok", data: { results: standings(101, 50), total_count: 150 } },
    );
    const rows = await new TournamentsResource(transport, Region.EU).groupStandings({
      tournamentId: 1,
      stageId: 2,
      groupId: 3,
    });
    assert.equal(rows.length, 150);
    assert.deepEqual(
      rows.map((r) => r.teamId),
      Array.from({ length: 150 }, (_, i) => i + 1),
    );
    assert.equal(calls.length, 2);
    for (const [i, { url }] of calls.entries()) {
      assert.equal(url.searchParams.get("page[number]"), String(i + 1));
      assert.equal(url.searchParams.get("page[size]"), "100");
      assert.equal(url.searchParams.has("page"), false);
      assert.equal(url.searchParams.has("per_page"), false);
    }
  });

  test("stops on a short page when the endpoint gives no total_count", async () => {
    const { transport, calls } = fakeTransport({
      status: "ok",
      data: { results: standings(1, 30) },
    });
    const rows = await new TournamentsResource(transport, Region.EU).standings({
      tournamentId: 1,
    });
    assert.equal(rows.length, 30);
    assert.equal(calls.length, 1);
  });

  test("stops once a full page reaches total_count instead of asking for an empty one", async () => {
    const { transport, calls } = fakeTransport({
      status: "ok",
      data: { results: standings(1, 100), total_count: 100 },
    });
    const rows = await new TournamentsResource(transport, Region.EU).standings({
      tournamentId: 1,
    });
    assert.equal(rows.length, 100);
    assert.equal(calls.length, 1);
  });

  test("caps a catalogue page at the endpoint's maximum size", async () => {
    const { transport, calls } = fakeTransport({
      status: "ok",
      data: { results: [], total_count: 0, page: 3 },
    });
    await new TournamentsResource(transport, Region.EU).list({ page: 3, pageSize: 500 });
    assert.equal(calls[0]!.url.searchParams.get("page[number]"), "3");
    assert.equal(calls[0]!.url.searchParams.get("page[size]"), "100");
  });

  test("walks every catalogue page until total_count is reached", async () => {
    const { transport, calls } = fakeTransport(
      { status: "ok", data: { results: [rawTournament({ id: 1 })], total_count: 2, page: 1 } },
      { status: "ok", data: { results: [rawTournament({ id: 2 })], total_count: 2, page: 2 } },
    );
    const pages: number[][] = [];
    for await (const page of new TournamentsResource(transport, Region.EU).listAll()) {
      pages.push(page.map((t) => t.id));
    }
    assert.deepEqual(pages, [[1], [2]]);
    assert.equal(calls.length, 2);
  });
});

describe("TournamentsResource requests", () => {
  test("asks the region's portal host, in English, on the tournaments pool", async () => {
    const { transport, calls } = fakeTransport({
      status: "ok",
      data: { results: [], total_count: 0 },
    });
    await new TournamentsResource(transport, Region.NA).teams({ tournamentId: 42 });
    const { url, opts } = calls[0]!;
    assert.equal(url.origin, "https://worldoftanks.com");
    assert.equal(url.pathname, "/tmsis/api/v1/tournament/teams/");
    assert.equal(url.searchParams.get("filter[language]"), "en");
    assert.equal(url.searchParams.get("filter[tournament_id]"), "42");
    assert.deepEqual(opts, { region: Region.NA, limit: RateLimit.Tournaments });
  });
});
