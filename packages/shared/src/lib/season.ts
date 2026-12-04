/**
 * The decorations the site wears at a given time of year.
 *
 * Decided in the READER'S browser and never on the server: the pages are ISR,
 * so a season read at render would stay on whatever page was last regenerated
 * inside the window, and a snowfall prerendered on January 6th would still be
 * falling on a quiet page in February. The pre-paint script in
 * `components/document` is generated from `SEASON_WINDOWS`, so the window is
 * written once, here.
 */
export enum Season {
  Winter = "winter",
}

/** A day of the year, month first (1-12), then day of the month. */
export type SeasonDay = readonly [month: number, day: number];

export interface SeasonWindow {
  season: Season;
  /** First day, inclusive. */
  from: SeasonDay;
  /** Last day, inclusive. May fall in the next year (`to` before `from`). */
  to: SeasonDay;
}

/** December 1st to Epiphany, local time. */
export const SEASON_WINDOWS: readonly SeasonWindow[] = [
  { season: Season.Winter, from: [12, 1], to: [1, 6] },
];

const dayKey = ([month, day]: SeasonDay) => month * 100 + day;

/** The season `date` falls in, in the reader's own timezone, or null. */
export function activeSeason(date: Date): Season | null {
  const today = (date.getMonth() + 1) * 100 + date.getDate();
  for (const { season, from, to } of SEASON_WINDOWS) {
    const start = dayKey(from);
    const end = dayKey(to);
    const inside =
      start <= end
        ? today >= start && today <= end
        : today >= start || today <= end;
    if (inside) return season;
  }
  return null;
}
