import { TopPlayersPeriod } from "../wargaming/wot/players/top/period";

/** The three windows a player's recent figures are computed over. */
export type RecentWindow = Exclude<TopPlayersPeriod, TopPlayersPeriod.Overall>;

const DAY_MS = 24 * 60 * 60 * 1000;

export const WINDOW_MS: Record<RecentWindow, number> = {
  [TopPlayersPeriod.Day]: DAY_MS,
  [TopPlayersPeriod.Week]: 7 * DAY_MS,
  [TopPlayersPeriod.Month]: 30 * DAY_MS,
};

export const RECENT_WINDOWS = Object.keys(WINDOW_MS) as RecentWindow[];

/** Where a window opens, read at `now`. */
export function windowCutoff(window: RecentWindow, now: number): Date {
  return new Date(now - WINDOW_MS[window]);
}

/**
 * The windows the account can have fought in, given Wargaming's
 * `last_battle_time`: a window that opened after the last battle is empty
 * whatever the snapshots say. The diff alone cannot know that: a vehicle row
 * stamped after the account's last player snapshot (a later fetch that found
 * the same battles) becomes the baseline only once it is older than the
 * cutoff, so for a while the battles before it read as inside the window, and
 * the hourly refresh, which is triggered by player snapshots, never comes back
 * to correct it. An account with no known last battle keeps every window open,
 * so the snapshots decide.
 */
export function openWindows(lastBattleAt: Date | null, now: number): RecentWindow[] {
  return RECENT_WINDOWS.filter(
    (w) => !lastBattleAt || lastBattleAt >= windowCutoff(w, now),
  );
}
