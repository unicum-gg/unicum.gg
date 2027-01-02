import type { SearchPlayerResult } from "@/app/api/[region]/players/search/route";
import type { Region } from "@unicum.gg/wargaming";
import type { ClanSearchResult, GlossarySummary } from "@unicum.gg/shared";
import type { TankSearchResult } from "@unicum.gg/core/wargaming/wot/tanks/resolve";
import type { MapSearchResult } from "@unicum.gg/core/wargaming/wot/maps";

/**
 * The search dialog's saved entries as data, apart from the hook that stores
 * them: the hook reaches the SDK to refresh them, and these decisions are what
 * a test has to pin without it.
 */
export type SearchHistoryItem =
  | { kind: "player"; region: Region; player: SearchPlayerResult }
  | { kind: "clan"; region: Region; clan: ClanSearchResult }
  | { kind: "tank"; region: Region; tank: TankSearchResult }
  | { kind: "map"; region: Region; map: MapSearchResult }
  // Region-less, like the term's own page: a definition reads the same on every
  // server, so a pinned term is one entry and not three.
  | { kind: "glossary"; term: GlossarySummary };

export type SearchHistory = {
  recent: SearchHistoryItem[];
  favorites: SearchHistoryItem[];
};

/**
 * What identifies an entry, and the only part of it worth trusting over time.
 *
 * A stored entry carries the row it was pinned from (nickname, clan tag, colors)
 * so the list paints instantly and still reads offline, but that copy is a
 * photograph: players change clan, clans rename. `refresh()` asks the API for
 * the current row of each of these ids and swaps the copy, so the key has to
 * survive everything the display can change.
 */
export function itemKey(item: SearchHistoryItem): string {
  switch (item.kind) {
    case "player":
      return `p:${item.region}:${item.player.account_id}`;
    case "clan":
      return `c:${item.region}:${item.clan.clan_id}`;
    case "tank":
      return `t:${item.region}:${item.tank.tank_id}`;
    case "map":
      return `m:${item.region}:${item.map.arena_id}`;
    case "glossary":
      return `g:${item.term.slug}`;
  }
}

/**
 * The saved lists with every entry the API resolved swapped for its current
 * row, in the same order. An entry it did not resolve keeps its stored copy, and
 * nothing is added: only what the reader still holds is ever replaced.
 */
export function withResolved(
  history: SearchHistory,
  fresh: Map<string, SearchHistoryItem>,
): SearchHistory {
  const apply = (list: SearchHistoryItem[]) =>
    list.map((item) => fresh.get(itemKey(item)) ?? item);
  return { recent: apply(history.recent), favorites: apply(history.favorites) };
}
