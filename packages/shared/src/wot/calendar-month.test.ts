import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  CALENDAR_FIRST_MONTH,
  CalendarMonthOutcome,
  calendarMonthBounds,
  calendarMonthHighlights,
  calendarMonthKey,
  calendarMonthOf,
  calendarMonthSegments,
  calendarMonthsWithEntries,
  isServedCalendarMonth,
  lastCalendarMonth,
  overlapsCalendarMonth,
  parseCalendarMonth,
  parseCalendarMonthKey,
  resolveCalendarMonthPage,
  servedCalendarMonths,
  shiftCalendarMonth,
} from "./calendar-month";

const utc = (iso: string) => new Date(iso);

describe("calendarMonthOf", () => {
  test("reads the month in UTC, not in the process's zone", () => {
    // 23:30 on 31 December in UTC is already January east of Greenwich.
    assert.deepEqual(calendarMonthOf(utc("2026-12-31T23:30:00Z")), { year: 2026, month: 12 });
    assert.deepEqual(calendarMonthOf(utc("2027-01-01T00:00:00Z")), { year: 2027, month: 1 });
  });
});

describe("shiftCalendarMonth", () => {
  test("carries across a year in both directions", () => {
    assert.deepEqual(shiftCalendarMonth({ year: 2026, month: 12 }, 1), { year: 2027, month: 1 });
    assert.deepEqual(shiftCalendarMonth({ year: 2027, month: 1 }, -1), { year: 2026, month: 12 });
    assert.deepEqual(shiftCalendarMonth({ year: 2026, month: 3 }, -15), { year: 2024, month: 12 });
  });
});

describe("the served range", () => {
  const now = utc("2027-01-02T14:00:00Z");

  test("starts at March 2025, the first monthly article with a calendar", () => {
    assert.deepEqual(CALENDAR_FIRST_MONTH, { year: 2025, month: 3 });
    assert.equal(isServedCalendarMonth({ year: 2025, month: 3 }, now), true);
    assert.equal(isServedCalendarMonth({ year: 2025, month: 2 }, now), false);
  });

  test("ends on the month after now, whose article is captured before it starts", () => {
    assert.deepEqual(lastCalendarMonth(now), { year: 2027, month: 2 });
    assert.equal(isServedCalendarMonth({ year: 2027, month: 2 }, now), true);
    assert.equal(isServedCalendarMonth({ year: 2027, month: 3 }, now), false);
  });

  test("lists every served month oldest first, with no gap and no repeat", () => {
    const months = servedCalendarMonths(now);
    // March 2025 to February 2027 inclusive.
    assert.equal(months.length, 24);
    assert.deepEqual(months[0], { year: 2025, month: 3 });
    assert.deepEqual(months.at(-1), { year: 2027, month: 2 });
    for (let i = 1; i < months.length; i++) {
      assert.deepEqual(months[i], shiftCalendarMonth(months[i - 1], 1));
    }
  });
});

describe("overlapsCalendarMonth", () => {
  const december = { year: 2026, month: 12 };

  test("takes an entry running across the month's edges on both months", () => {
    const start = utc("2026-11-25T10:00:00Z");
    const end = utc("2026-12-03T10:00:00Z");
    assert.equal(overlapsCalendarMonth(start, end, { year: 2026, month: 11 }), true);
    assert.equal(overlapsCalendarMonth(start, end, december), true);
    assert.equal(overlapsCalendarMonth(start, end, { year: 2027, month: 1 }), false);
  });

  test("reads the end as exclusive, so an all-day entry ending on the 30th stays in November", () => {
    // Last day 30 November: stored as ending at midnight on 1 December.
    const start = utc("2026-11-28T00:00:00Z");
    const end = calendarMonthBounds(december).start;
    assert.equal(overlapsCalendarMonth(start, end, december), false);
    assert.equal(overlapsCalendarMonth(start, end, { year: 2026, month: 11 }), true);
  });

  test("places a one-minute update on the month it lands in", () => {
    const start = utc("2026-12-15T04:00:00Z");
    const end = utc("2026-12-15T04:01:00Z");
    assert.equal(overlapsCalendarMonth(start, end, december), true);
  });
});

describe("parseCalendarMonth", () => {
  test("reads the page's own segments as canonical", () => {
    assert.deepEqual(parseCalendarMonth("2026", "12"), {
      month: { year: 2026, month: 12 },
      canonical: true,
    });
    assert.deepEqual(parseCalendarMonth("2027", "01"), {
      month: { year: 2027, month: 1 },
      canonical: true,
    });
  });

  test("reads an unpadded month as the same month, to be redirected", () => {
    assert.deepEqual(parseCalendarMonth("2027", "1"), {
      month: { year: 2027, month: 1 },
      canonical: false,
    });
  });

  test("refuses what names no month", () => {
    for (const [year, month] of [
      ["2026", "13"],
      ["2026", "00"],
      ["2026", "0"],
      ["26", "12"],
      ["2026", "dec"],
      ["2026", "012"],
      ["2026", "1.5"],
    ]) {
      assert.equal(parseCalendarMonth(year, month), null, `${year}/${month}`);
    }
  });

  test("round-trips through the segments it is built from", () => {
    for (const at of servedCalendarMonths(utc("2027-01-02T00:00:00Z"))) {
      const { year, month } = calendarMonthSegments(at);
      assert.deepEqual(parseCalendarMonth(year, month), { month: at, canonical: true });
    }
  });
});

describe("calendarMonthKey", () => {
  test("is the API's one spelling, and nothing else reads back", () => {
    assert.equal(calendarMonthKey({ year: 2027, month: 1 }), "2027-01");
    assert.deepEqual(parseCalendarMonthKey("2027-01"), { year: 2027, month: 1 });
    assert.equal(parseCalendarMonthKey("2027-1"), null);
    assert.equal(parseCalendarMonthKey("2027/01"), null);
    assert.equal(parseCalendarMonthKey("2027-13"), null);
  });
});

describe("resolveCalendarMonthPage", () => {
  const now = utc("2027-01-02T14:00:00Z");

  test("serves a month of the range at its own address", () => {
    assert.deepEqual(resolveCalendarMonthPage("2026", "12", now), {
      outcome: CalendarMonthOutcome.Page,
      month: { year: 2026, month: 12 },
    });
  });

  test("sends another spelling of a served month to its page", () => {
    assert.deepEqual(resolveCalendarMonthPage("2027", "2", now), {
      outcome: CalendarMonthOutcome.Redirect,
      month: { year: 2027, month: 2 },
    });
  });

  test("answers 404 outside the range, whatever the spelling", () => {
    // Before the first article, past the month after now, and an unpadded
    // month past the range, which must not be redirected onto a 404.
    for (const [year, month] of [
      ["2025", "02"],
      ["2027", "03"],
      ["2027", "3"],
      ["2026", "13"],
    ]) {
      assert.deepEqual(
        resolveCalendarMonthPage(year, month, now),
        { outcome: CalendarMonthOutcome.NotFound },
        `${year}/${month}`,
      );
    }
  });
});

describe("calendarMonthsWithEntries", () => {
  test("keeps the months an entry touches, a month-crossing entry on both", () => {
    const now = utc("2025-06-15T00:00:00Z");
    const months = calendarMonthsWithEntries(
      [
        { start: utc("2025-03-10T00:00:00Z"), end: utc("2025-03-12T00:00:00Z") },
        { start: utc("2025-04-28T00:00:00Z"), end: utc("2025-05-03T00:00:00Z") },
      ],
      now,
    );
    // March, April and May; June and July (the month after now) hold nothing.
    assert.deepEqual(months, [
      { year: 2025, month: 3 },
      { year: 2025, month: 4 },
      { year: 2025, month: 5 },
    ]);
  });

  test("never reaches outside the served range, even for an entry that does", () => {
    const now = utc("2025-04-15T00:00:00Z");
    const months = calendarMonthsWithEntries(
      [{ start: utc("2024-12-01T00:00:00Z"), end: utc("2026-01-01T00:00:00Z") }],
      now,
    );
    assert.deepEqual(months, servedCalendarMonths(now));
  });
});

describe("calendarMonthHighlights", () => {
  const entry = (title: string, icon: string, day: number, fr?: string) => ({
    title,
    titles: fr ? { en: title, fr } : ({ en: title } as Record<string, string>),
    icon,
    start: new Date(Date.UTC(2026, 11, day)),
  });

  test("names what a reader plays or watches before the sales and updates", () => {
    const titles = calendarMonthHighlights(
      [
        entry("Update 2.4.1", "arrow-down-to-line", 1),
        entry("Holiday Sale", "star", 2),
        entry("Holiday Ops", "calendar", 10),
        entry("WCI Finals", "signal-stream", 5),
      ],
      "en",
      3,
    );
    assert.deepEqual(titles, ["WCI Finals", "Holiday Ops", "Update 2.4.1"]);
  });

  test("reads each title in the reader's language and names it once", () => {
    const titles = calendarMonthHighlights(
      [
        entry("Winter Raid", "calendar", 10, "Raid hivernal"),
        entry("Winter Raid", "calendar", 11, "Raid hivernal"),
        entry("Clan Showdown", "swords", 12),
      ],
      "fr",
      5,
    );
    assert.deepEqual(titles, ["Raid hivernal", "Clan Showdown"]);
  });
});
