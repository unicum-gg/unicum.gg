import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { Region } from "@unicum.gg/wargaming";
import {
  flattenHistory,
  hrefForRow,
  itemToRow,
  rowToItem,
  type SelectableRow,
} from "./row-model";
import type { SearchHistoryItem } from "../../hooks/search-history-state";

const player = {
  kind: "player",
  region: Region.NA,
  player: { account_id: 1001, nickname: "Straik" },
} as unknown as SearchHistoryItem;

const clan = {
  kind: "clan",
  region: Region.EU,
  clan: { clan_id: 500, tag: "FAME", name: "Fame", members_count: 80 },
} as unknown as SearchHistoryItem;

const term = {
  kind: "glossary",
  term: { slug: "wn8", term: "WN8", category: "ratings" },
} as unknown as SearchHistoryItem;

describe("hrefForRow", () => {
  // Every row now renders a real link, and the same function feeds the prefetch
  // and the plain-click navigation: the address a middle click opens has to be
  // the page a plain click opens.
  test("a player row opens the player's page on its own region", () => {
    assert.equal(hrefForRow(itemToRow(player, true)), "/na/players/Straik");
  });

  test("a clan row opens the clan by its tag", () => {
    assert.equal(hrefForRow(itemToRow(clan, false)), "/eu/clans/FAME");
  });

  test("a glossary row has no region in its address", () => {
    assert.equal(hrefForRow(itemToRow(term, true)), "/glossary/wn8");
  });

  test("a tank and a map open by their slug", () => {
    const tank = {
      type: "tank",
      region: Region.ASIA,
      key: "t",
      tank: { tank_id: 1, slug: "is-7" },
    } as unknown as SelectableRow;
    const map = {
      type: "map",
      region: Region.EU,
      key: "m",
      map: { arena_id: "10_hills", slug: "mines" },
    } as unknown as SelectableRow;
    assert.equal(hrefForRow(tank), "/asia/tanks/is-7");
    assert.equal(hrefForRow(map), "/eu/maps/mines");
  });
});

describe("saved entries", () => {
  // What the dialog stores is the row it was handed, crests included, so a
  // round trip through the history must carry every field it did not name.
  test("a row round-trips through the history with its crests", () => {
    const crested = {
      ...player,
      player: { ...(player as { player: object }).player, is_supporter: true },
    } as SearchHistoryItem;
    assert.deepEqual(rowToItem(itemToRow(crested, true)), crested);
  });

  test("a favorite is not repeated among the recent ones", () => {
    const rows = flattenHistory([player, clan], [clan], ((k: string) => k) as never);
    const keys = rows.map((r) => r.key);
    assert.deepEqual(keys, [
      "h-recent",
      "r-p-na-1001",
      "h-favorites",
      "f-c-eu-500",
    ]);
  });
});
