"use client";

import { useCallback, useEffect, useState } from "react";
import { resolveHistoryItems } from "./search-history-resolve";
import STORAGE from "@/constants/storage";
import {
  itemKey,
  withResolved,
  type SearchHistory,
  type SearchHistoryItem,
} from "./search-history-state";
import { DEFAULT_LOCALE } from "@/lib/translations";

export { itemKey, type SearchHistoryItem } from "./search-history-state";

const STORAGE_KEY = STORAGE.LOCAL_STORAGE.SEARCH_HISTORY;
const MAX_RECENT = 5;

const EMPTY: SearchHistory = { recent: [], favorites: [] };

function loadFromStorage(): SearchHistory {
  if (typeof window === "undefined") return EMPTY;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return EMPTY;
  try {
    const parsed = JSON.parse(raw) as Partial<SearchHistory>;
    return {
      recent: Array.isArray(parsed.recent) ? parsed.recent : [],
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
    };
  } catch {
    return EMPTY;
  }
}

// Module-level shared state so all useSearchHistory instances on the same
// page stay in sync without a React context provider.
let sharedState: SearchHistory = EMPTY;
const listeners = new Set<(s: SearchHistory) => void>();

function broadcast(next: SearchHistory) {
  sharedState = next;
  for (const fn of listeners) fn(next);
}

function persist(next: SearchHistory) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

// Cross-tab sync — storage event only fires for OTHER tabs, which is exactly
// what we want here (same-tab sync is handled by broadcast()).
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY) return;
    broadcast(loadFromStorage());
  });
}

export function useSearchHistory() {
  const [state, setState] = useState<SearchHistory>(sharedState);

  useEffect(() => {
    listeners.add(setState);
    // Hydrate from localStorage on mount and broadcast to all instances.
    broadcast(loadFromStorage());
    return () => { listeners.delete(setState); };
  }, []);

  const addRecent = useCallback((item: SearchHistoryItem) => {
    const key = itemKey(item);
    const next = {
      favorites: sharedState.favorites,
      recent: [item, ...sharedState.recent.filter((i) => itemKey(i) !== key)].slice(0, MAX_RECENT),
    };
    broadcast(next);
    persist(next);
  }, []);

  const removeRecent = useCallback((item: SearchHistoryItem) => {
    const key = itemKey(item);
    const next = {
      favorites: sharedState.favorites,
      recent: sharedState.recent.filter((i) => itemKey(i) !== key),
    };
    broadcast(next);
    persist(next);
  }, []);

  const toggleFavorite = useCallback((item: SearchHistoryItem) => {
    const key = itemKey(item);
    const isFav = sharedState.favorites.some((i) => itemKey(i) === key);
    const next = {
      recent: sharedState.recent,
      favorites: isFav
        ? sharedState.favorites.filter((i) => itemKey(i) !== key)
        : [...sharedState.favorites, item],
    };
    broadcast(next);
    persist(next);
  }, []);

  const isFavorite = useCallback(
    (item: SearchHistoryItem): boolean => {
      const key = itemKey(item);
      return state.favorites.some((i) => itemKey(i) === key);
    },
    [state.favorites],
  );

  return {
    recent: state.recent,
    favorites: state.favorites,
    addRecent,
    removeRecent,
    toggleFavorite,
    isFavorite,
    refresh: refreshFromApi,
  };
}

/** How long a resolved list is considered current. The dialog asks on every
 * open, and a reader opens it many times a session, so this keeps the common
 * case free while a clan change still lands within the minute. */
const REFRESH_INTERVAL_MS = 60_000;
let lastRefreshAt = 0;

/**
 * Replace each entry's stored copy with the row the API returns for its id.
 *
 * Call it when the list is about to be read. Everything the copy holds beyond
 * the id is a display detail that goes out of date on its own: a favorited
 * player who changed clan kept showing the old tag, and one who was renamed kept
 * a label that no longer opened a page. Entries the API does not resolve keep
 * their copy, so the list never loses a row over a failed lookup.
 */
async function refreshFromApi(): Promise<void> {
  const now = Date.now();
  if (now - lastRefreshAt < REFRESH_INTERVAL_MS) return;
  lastRefreshAt = now;

  // The document's own language, not a hook: this runs from a module-level
  // refresh with no React context, and `<html lang>` is what the page already
  // states it is.
  const fresh = await resolveHistoryItems(
    [...sharedState.recent, ...sharedState.favorites],
    document.documentElement.lang || DEFAULT_LOCALE,
  );
  if (fresh.size === 0) {
    // Nothing came back (no entries, or every region's call failed). Let the
    // next open try again rather than sitting out the interval.
    lastRefreshAt = 0;
    return;
  }

  // Applied to the lists as they stand NOW rather than as they stood when the
  // request left. Every mount of this hook rebroadcasts the store as a new
  // object, so a guard on identity threw the answer away whenever anything
  // subscribed during the round trip (the dialog's own double mount in
  // development did it every time), and the entries kept a copy with no crests
  // for another minute. Mapping the current lists keeps what that guard was
  // for: an entry removed while the request was in flight stays removed.
  const current = sharedState;
  const next = withResolved(current, fresh);
  if (JSON.stringify(next) === JSON.stringify(current)) return;
  broadcast(next);
  persist(next);
}
