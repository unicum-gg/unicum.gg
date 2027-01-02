import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { PgDialect } from "drizzle-orm/pg-core";
import { ErasureAction, REGIONAL_TARGETS } from "./plan";
import {
  globalStatements,
  identityArray,
  idArray,
  profileNames,
  regionalStatement,
  signedInAccountsQuery,
} from "./statements";

const dialect = new PgDialect();
const render = (q: Parameters<PgDialect["sqlToQuery"]>[0]) => dialect.sqlToQuery(q);

describe("idArray", () => {
  test("renders a typed literal", () => {
    assert.equal(render(idArray([1, 22], "bigint")).sql, "'{1,22}'::bigint[]");
  });

  test("refuses anything that is not an integer", () => {
    assert.throws(() => idArray([1.5], "bigint"));
    assert.throws(() => idArray([Number.NaN], "integer"));
  });
});

describe("identityArray", () => {
  test("renders the region-prefixed ids the signed-in side stores", () => {
    assert.equal(render(identityArray("eu", [5, 6])).sql, "ARRAY['eu-5','eu-6']::text[]");
  });

  test("refuses a region that is not a plain word", () => {
    assert.throws(() => identityArray("eu'; --", [1]));
  });
});

describe("regionalStatement", () => {
  const target = (table: string) => REGIONAL_TARGETS.find((t) => t.table === table)!;

  test("deletes an account's own rows by account", () => {
    const q = render(regionalStatement("na", target("player_marks"), [7], [])!);
    assert.equal(q.sql, `DELETE FROM "na_player_marks" WHERE account_id = ANY('{7}'::bigint[])`);
  });

  test("deletes the snapshot family by player row, and skips it with none", () => {
    const snapshots = target("tank_snapshots");
    assert.equal(regionalStatement("eu", snapshots, [7], []), null);
    const q = render(regionalStatement("eu", snapshots, [7], [42])!);
    assert.equal(q.sql, `DELETE FROM "eu_tank_snapshots" WHERE player_id = ANY('{42}'::integer[])`);
  });

  test("clears a tournament team's owner to null, the column allowing it", () => {
    const owner = REGIONAL_TARGETS.find(
      (t) => t.action === ErasureAction.ClearColumns && t.match === "owner_account_id",
    )!;
    const q = render(regionalStatement("eu", owner, [7], [])!);
    assert.match(q.sql, /SET "owner_account_id" = NULL\s+WHERE/);
  });

  test("clears a clan's leader and the name beside it, and nothing else", () => {
    const leader = REGIONAL_TARGETS.find(
      (t) => t.action === ErasureAction.ClearColumns && t.match === "leader_id",
    )!;
    const q = render(regionalStatement("eu", leader, [7], [])!);
    // Both columns are NOT NULL: a cleared leader takes the clan table's own
    // "nobody", which is what a disbanded clan already holds.
    assert.match(q.sql, /^UPDATE "eu_clans" SET "leader_id" = 0, "leader_name" = ''\s+WHERE "leader_id" = ANY/);
  });

  test("scrubs battles through their trigger with a no-op update on every place a battle names an account", () => {
    const q = render(regionalStatement("asia", target("battles"), [7], [])!).sql;
    assert.match(q, /^UPDATE "asia_battles" SET player_ids = player_ids/);
    for (const column of ["player_ids &&", "reported_by &&", "replay_by = ANY"]) {
      assert.ok(q.includes(column), column);
    }
  });
});

describe("globalStatements", () => {
  test("names the region on every global table, so another realm's account with the same id is untouched", () => {
    for (const statement of globalStatements("eu", [7])) {
      const q = render(statement);
      assert.ok(q.params.includes("eu") || q.sql.includes("'eu-7'"), q.sql);
    }
  });

  test("keeps the replaced mark record and drops the erased holder's name from it", () => {
    const update = globalStatements("eu", [7])
      .map((s) => render(s).sql)
      .find((s) => s.startsWith("UPDATE mark_records"));
    assert.ok(update?.includes("previous_nickname = NULL"));
  });
});

describe("signedInAccountsQuery", () => {
  test("looks signed-in accounts up by their Wargaming link", () => {
    const q = render(signedInAccountsQuery("na", [9])).sql;
    assert.match(q, /provider_id = 'wargaming' AND account_id = ANY\(ARRAY\['na-9'\]::text\[\]\)/);
  });
});

describe("profileNames", () => {
  test("names every page an erased profile can be cached under, former nicknames included", () => {
    assert.deepEqual(
      profileNames([
        { nickname: "NewName", former: ["OldName", "newname", " ", "Older"] },
        { nickname: "", former: null },
      ]),
      ["NewName", "OldName", "Older"],
    );
  });
});
