import { useSyncExternalStore } from "react";

/** How long a link wears its "New" badge after the date below. */
export const NEW_BADGE_DAYS = 15;

/**
 * When each sidebar link last changed in a way a reader would notice, keyed by
 * the link's own id. Moving a date is the whole job of announcing an update:
 * the badge shows from that day and goes away by itself `NEW_BADGE_DAYS` later,
 * so nothing here ever needs removing to keep the sidebar quiet.
 *
 * One table rather than a field on each link, because the links come from
 * three places (`navSections`, the "More" menu and the project group) and a
 * date spread across them is a date somebody forgets to move.
 */
export const NAV_UPDATED_AT: Readonly<Record<string, string>> = {
  battles: "2026-12-23",
  "top-players": "2026-12-20",
  "clans-onslaught": "2026-11-29",
  "top-clans": "2026-12-04",
  calendar: "2026-11-26",
  "all-maps": "2026-11-27",
  "map-changes": "2026-11-26",
  "tank-performances": "2026-12-21",
  "tank-moe": "2026-12-23",
  coverage: "2026-12-24",
  // The Discord boost panel and its profile crest.
  support: "2027-01-02",
  // Move both to the day they ship: the badge counts its fifteen days from here.
  "clan-finder": "2026-12-01",
  "players-clanless": "2026-12-23",
  "players-tanks": "2026-12-30",
  "players-streamers": "2026-12-31",
  // The tournament rating: the player board and the clan board built on it.
  "players-tournaments": "2027-01-01",
  "clans-tournaments": "2027-01-01",
  chat: "2026-12-11",
  // The mod became mods: a catalogue and one page per mod.
  mod: "2026-12-14",
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whether the link still wears its badge on `day` (days since the epoch). */
export function isRecentlyUpdated(id: string, day: number): boolean {
  const date = NAV_UPDATED_AT[id];
  if (!date) return false;
  const from = Date.parse(`${date}T00:00:00Z`) / DAY_MS;
  return day >= from && day < from + NEW_BADGE_DAYS;
}

const noop = () => () => {};
const today = () => Math.floor(Date.now() / DAY_MS);
const onServer = () => null;

/**
 * Today, in days since the epoch, on the client only: null on the server and on
 * the first client render. The pages are prerendered and cached, so a badge
 * decided on the server would outlive its fifteen days for as long as the
 * cached page did, and disagree with the client's tree the day it expires.
 * A day rather than a timestamp, so the snapshot holds still between renders.
 */
export function useToday(): number | null {
  return useSyncExternalStore(noop, today, onServer);
}
