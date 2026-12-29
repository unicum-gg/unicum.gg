/**
 * What a calendar entry is, read from its icon token rather than its category
 * label: the label is localized, and the monthly articles word it loosely
 * ("Livestream", "Live Stream", "Stream"), while the icon is the one field
 * Wargaming writes the same everywhere.
 */
export enum CalendarKind {
  Event = "event",
  BattlePass = "battle-pass",
  Specials = "specials",
  Update = "update",
  /** Tournaments and clan events (Maneuvers, Onslaught Legends), from the
   * monthly articles. */
  Competitive = "competitive",
  /** Broadcasts (the WCI finals, Clan Showdown), from the monthly articles. */
  Livestream = "livestream",
  Other = "other",
}

const KIND_BY_ICON: Record<string, CalendarKind> = {
  // The home widget draws an event as `calendar-days`, the monthly articles
  // as `calendar`.
  "calendar-days": CalendarKind.Event,
  calendar: CalendarKind.Event,
  swords: CalendarKind.Competitive,
  "signal-stream": CalendarKind.Livestream,
  "battle-pass": CalendarKind.BattlePass,
  star: CalendarKind.Specials,
  "arrow-down-to-line": CalendarKind.Update,
};

export const calendarKind = (icon: string): CalendarKind =>
  KIND_BY_ICON[icon] ?? CalendarKind.Other;

/**
 * An update is published as a one-minute entry marking when it goes live, so
 * it is drawn as a moment rather than as a span.
 */
export const isCalendarMoment = (start: Date, end: Date): boolean =>
  end.getTime() - start.getTime() < 10 * 60 * 1000;

/**
 * The portal language codes that can stand for one of our locales, best first.
 * Our locale usually IS the portal's code; the exceptions are the portals that
 * publish a regional variant (NA's `pt-br` and `es-ar`, Asia's `zh-sg`).
 */
const PORTAL_ALIASES: Record<string, readonly string[]> = {
  pt: ["pt-br"],
  es: ["es", "es-ar"],
  zh: ["zh-sg", "zh-cn", "zh-tw"],
};

/** The language every portal publishes, and what `calendarTitle` falls back to. */
export const DEFAULT_CALENDAR_LANGUAGE = "en";

/**
 * The portal codes `calendarTitle` reads for one of our locales, in the order
 * it reads them: whatever can stand for it, then English.
 *
 * Published so a reader can be served only what they will be shown. A calendar
 * entry carries its title and its text in every language its portal publishes
 * (eleven on Europe), and nothing renders more than one of them, so the other
 * ten are the bulk of a payload nobody reads: measured on Europe, 2026-12-29,
 * 199 entries came to 844 KB of which 82% was `descriptions`.
 */
export function calendarLanguageCodes(locale: string): string[] {
  const codes = [...(PORTAL_ALIASES[locale] ?? [locale])];
  if (!codes.includes(DEFAULT_CALENDAR_LANGUAGE)) codes.push(DEFAULT_CALENDAR_LANGUAGE);
  return codes;
}

/** The entry's title (or text) in the reader's language, English when the
 * portal did not publish it in theirs. */
export function calendarTitle(
  titles: Record<string, string>,
  locale: string,
  fallback: string,
): string {
  for (const code of PORTAL_ALIASES[locale] ?? [locale]) {
    if (titles[code]) return titles[code];
  }
  return titles.en ?? fallback;
}
