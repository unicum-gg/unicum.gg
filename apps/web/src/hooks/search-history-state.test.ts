import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  itemKey,
  withResolved,
  type SearchHistory,
  type SearchHistoryItem,
} from "./search-history-state";

const stale = {
  kind: "player",
  region: "eu",
  player: { account_id: 554095149, nickname: "_Winnie", clan: null },
} as unknown as SearchHistoryItem;

const crested = {
  kind: "player",
  region: "eu",
  player: {
    account_id: 554095149,
    nickname: "_Winnie",
    clan: { tag: "DOUBT", color: "#6F0FC0" },
    is_supporter: true,
    twitch_login: "license__",
  },
} as unknown as SearchHistoryItem;

const clan = {
  kind: "clan",
  region: "eu",
  clan: { clan_id: 500025989, tag: "FAME" },
} as unknown as SearchHistoryItem;

describe("withResolved", () => {
  // The resolved row replaces the stored copy whole, which is how a recent
  // entry saved before it wore any crest comes to wear them.
  test("an entry takes the row the API resolved, crests included", () => {
    const history: SearchHistory = { recent: [stale, clan], favorites: [stale] };
    const next = withResolved(history, new Map([[itemKey(crested), crested]]));
    assert.deepEqual(next, { recent: [crested, clan], favorites: [crested] });
  });

  test("an entry the API did not resolve keeps its stored copy", () => {
    const history: SearchHistory = { recent: [clan], favorites: [] };
    assert.deepEqual(withResolved(history, new Map()), history);
  });

  // Applied to the lists as they stand when the answer lands: an entry removed
  // during the round trip must not come back because the API resolved it.
  test("nothing the reader no longer holds is added back", () => {
    const history: SearchHistory = { recent: [clan], favorites: [] };
    const next = withResolved(history, new Map([[itemKey(crested), crested]]));
    assert.deepEqual(next, { recent: [clan], favorites: [] });
  });
});
