import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  TournamentRangeColumn,
  TournamentShow,
  TournamentSortBy,
  TournamentSortDir,
} from "@unicum.gg/shared/wot/tournaments";
import { TournamentGameMode } from "@unicum.gg/wargaming";
import {
  defaultTournamentQuery,
  isDefaultTournamentQuery,
  parseTournamentQuery,
  TOURNAMENTS_PAGE_SIZE,
  tournamentApiQuery,
  tournamentRangeBound,
  writeTournamentQuery,
} from "./query";

const OPEN = TournamentShow.Open;
const SETTLED = TournamentShow.All;

describe("parseTournamentQuery", () => {
  test("an empty URL is the realm's own opening view", () => {
    assert.deepEqual(
      parseTournamentQuery("", OPEN),
      defaultTournamentQuery(OPEN),
    );
    // And the opening view is the realm's, not a constant: China holds 1,308
    // tournaments and not one of them open.
    assert.equal(parseTournamentQuery("", SETTLED).show, TournamentShow.All);
  });

  test("reads every control the board publishes", () => {
    const q = parseTournamentQuery(
      "?show=completed&mode=ctf,comp7&size=7&tier=8,10&featured=1&q=joust&rc=tier&min=8&max=10&sort=teams&dir=asc&page=3",
      OPEN,
    );
    assert.equal(q.show, TournamentShow.Completed);
    assert.deepEqual(q.modes, [
      TournamentGameMode.Standard,
      TournamentGameMode.Onslaught,
    ]);
    assert.deepEqual(q.sizes, [7]);
    assert.deepEqual(q.tiers, [8, 10]);
    assert.equal(q.featured, true);
    assert.equal(q.q, "joust");
    assert.equal(q.rangeColumn, TournamentRangeColumn.Tier);
    assert.equal(q.rangeMin, "8");
    assert.equal(q.rangeMax, "10");
    assert.equal(q.sort, TournamentSortBy.Teams);
    assert.equal(q.dir, TournamentSortDir.Asc);
    assert.equal(q.page, 3);
  });

  test("falls back rather than rejecting, since a reader cannot see the URL", () => {
    const q = parseTournamentQuery(
      "?show=nonsense&mode=ctf,retired_mode&sort=rubbish&page=0",
      OPEN,
    );
    assert.equal(q.show, OPEN);
    // One unreadable chip narrows by the others rather than emptying the page.
    assert.deepEqual(q.modes, [TournamentGameMode.Standard]);
    assert.equal(q.sort, null);
    assert.equal(q.page, 1);
  });

  test("a search keeps the spaces inside it", () => {
    assert.equal(parseTournamentQuery("?q=1+VS+1", OPEN).q, "1 VS 1");
  });
});

describe("writeTournamentQuery", () => {
  test("the opening view writes nothing at all", () => {
    assert.equal(writeTournamentQuery("", defaultTournamentQuery(OPEN), OPEN), "");
    // Compared against a constant instead of the realm's own slice, a settled
    // realm would carry `?show=all` on the very view it opens with.
    assert.equal(
      writeTournamentQuery("", defaultTournamentQuery(SETTLED), SETTLED),
      "",
    );
  });

  test("round-trips every control", () => {
    const search =
      "show=completed&mode=ctf%2Ccomp7&size=7&tier=8%2C10&featured=1&q=joust&rc=tier&min=8&max=10&sort=teams&dir=asc&page=3";
    const parsed = parseTournamentQuery(`?${search}`, OPEN);
    assert.deepEqual(
      parseTournamentQuery(`?${writeTournamentQuery("", parsed, OPEN)}`, OPEN),
      parsed,
    );
  });

  test("drops a range column with no bound, and a direction that changes nothing", () => {
    const q = {
      ...defaultTournamentQuery(OPEN),
      rangeColumn: TournamentRangeColumn.Tier,
      sort: TournamentSortBy.Teams,
      dir: TournamentSortDir.Desc,
    };
    const written = writeTournamentQuery("", q, OPEN);
    assert.equal(written.includes("rc="), false);
    assert.equal(written.includes("dir="), false);
    assert.equal(written.includes("sort=teams"), true);
  });

  test("keeps params the page already carried", () => {
    // The locale prefix aside, a reader can arrive with anything on the URL and
    // a filter must not throw it away.
    const written = writeTournamentQuery(
      "?utm_source=discord",
      { ...defaultTournamentQuery(OPEN), featured: true },
      OPEN,
    );
    assert.equal(new URLSearchParams(written).get("utm_source"), "discord");
  });

  test("page one is written as no page at all", () => {
    const q = { ...defaultTournamentQuery(OPEN), page: 1 };
    assert.equal(writeTournamentQuery("", q, OPEN).includes("page="), false);
    assert.equal(
      writeTournamentQuery("", { ...q, page: 2 }, OPEN).includes("page=2"),
      true,
    );
  });
});

describe("isDefaultTournamentQuery", () => {
  test("is true for exactly the view the server rendered", () => {
    assert.equal(
      isDefaultTournamentQuery(defaultTournamentQuery(OPEN), OPEN),
      true,
    );
    assert.equal(
      isDefaultTournamentQuery(
        { ...defaultTournamentQuery(OPEN), featured: true },
        OPEN,
      ),
      false,
    );
    assert.equal(
      isDefaultTournamentQuery({ ...defaultTournamentQuery(OPEN), page: 2 }, OPEN),
      false,
    );
  });
});

describe("tournamentApiQuery", () => {
  test("turns the page into a limit and an offset", () => {
    const q = { ...defaultTournamentQuery(OPEN), page: 3 };
    const api = tournamentApiQuery(q);
    assert.equal(api.limit, TOURNAMENTS_PAGE_SIZE);
    assert.equal(api.offset, 2 * TOURNAMENTS_PAGE_SIZE);
  });

  test("leaves out what is not filtering, so the URL and the call agree", () => {
    const api = tournamentApiQuery(defaultTournamentQuery(OPEN));
    assert.equal(api.modes, undefined);
    assert.equal(api.sizes, undefined);
    assert.equal(api.tiers, undefined);
    assert.equal(api.featured, undefined);
    assert.equal(api.q, undefined);
    assert.equal(api.range_column, undefined);
    assert.equal(api.sort, undefined);
    assert.equal(api.dir, undefined);
  });

  test("sends the range column only once a bound is a number", () => {
    const base = {
      ...defaultTournamentQuery(OPEN),
      rangeColumn: TournamentRangeColumn.Teams,
    };
    assert.equal(tournamentApiQuery({ ...base, rangeMin: "" }).range_column, undefined);
    // Half-typed input must not reach the API as NaN.
    assert.equal(tournamentApiQuery({ ...base, rangeMin: "-" }).range_min, undefined);
    assert.equal(tournamentApiQuery({ ...base, rangeMin: "-" }).range_column, undefined);
    const banded = tournamentApiQuery({ ...base, rangeMin: "100" });
    assert.equal(banded.range_min, 100);
    assert.equal(banded.range_column, TournamentRangeColumn.Teams);
  });

  test("keeps a bound of zero, which is a real filter", () => {
    const api = tournamentApiQuery({
      ...defaultTournamentQuery(OPEN),
      rangeColumn: TournamentRangeColumn.Teams,
      rangeMax: "0",
    });
    assert.equal(api.range_max, 0);
    assert.equal(api.range_column, TournamentRangeColumn.Teams);
  });
});

describe("tournamentRangeBound", () => {
  test("bounds the pages on the catalogue, not on the slice rendered", () => {
    // Europe, 2026-12-30: 259 open tournaments against 13,556 held. Judged on
    // the slice, the server knew six pages and answered 404 to page 7 of the
    // archive, which a reader reaches from the All tab and from any link
    // anybody shares of it.
    assert.equal(
      tournamentRangeBound({ totalCount: 259, catalogueCount: 13_556 }),
      13_556,
    );
  });

  test("is the same number when the slice IS the catalogue", () => {
    // China, where every tournament has settled, so the realm opens on All.
    assert.equal(
      tournamentRangeBound({ totalCount: 1308, catalogueCount: 1308 }),
      1308,
    );
  });

  test("errs towards a page that renders if the two are passed the wrong way round", () => {
    assert.equal(
      tournamentRangeBound({ totalCount: 13_556, catalogueCount: 259 }),
      13_556,
    );
  });
});
