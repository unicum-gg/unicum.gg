import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { is } from "drizzle-orm";
import { PgTable, getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "../../../shared/src/db/schema/index";
import {
  BlankValue,
  ErasureAction,
  EXEMPT_COLUMNS,
  GLOBAL_STEPS,
  guardedTables,
  isAccountColumn,
  REGIONAL_TARGETS,
  unprefixedTable,
} from "./plan";

const REGIONS = ["eu", "na", "asia", "cn", "ru"];

/** Every drizzle table the schema declares, per-region factories included. */
function allTables(): PgTable[] {
  const out: PgTable[] = [];
  for (const value of Object.values(schema)) {
    if (is(value, PgTable)) out.push(value);
    else if (value && typeof value === "object") {
      for (const inner of Object.values(value as Record<string, unknown>)) {
        if (is(inner, PgTable)) out.push(inner);
      }
    }
  }
  return out;
}

describe("REGIONAL_TARGETS", () => {
  test("places every account column the schema declares", () => {
    const regional = new Map<string, Set<string>>();
    for (const target of REGIONAL_TARGETS) {
      const cols = regional.get(target.table) ?? new Set<string>();
      if (target.action === ErasureAction.DeleteByAccount) cols.add("account_id");
      if (target.action === ErasureAction.DeleteByPlayer) cols.add("player_id");
      if (target.action === ErasureAction.ClearColumns) cols.add(target.match);
      if (target.action === ErasureAction.ScrubBattles) cols.add("*");
      regional.set(target.table, cols);
    }
    const unplaced: string[] = [];
    for (const table of allTables()) {
      const config = getTableConfig(table);
      const name = unprefixedTable(config.name, REGIONS);
      for (const column of config.columns) {
        if (!isAccountColumn(column.name)) continue;
        const key = `${name}.${column.name}`;
        const placed =
          regional.get(name)?.has(column.name) ||
          regional.get(name)?.has("*") ||
          GLOBAL_STEPS.includes(name) ||
          key in EXEMPT_COLUMNS;
        if (!placed) unplaced.push(key);
      }
    }
    assert.deepEqual([...new Set(unplaced)].sort(), []);
  });

  test("never clears a NOT NULL column to NULL", () => {
    // A null written into one aborts the whole erasure transaction, which is
    // how the first dry run on the mails failed (eu_clans.leader_id).
    const wrong: string[] = [];
    for (const target of REGIONAL_TARGETS) {
      if (target.action !== ErasureAction.ClearColumns || target.blank !== BlankValue.Null) continue;
      for (const table of allTables()) {
        const config = getTableConfig(table);
        if (unprefixedTable(config.name, REGIONS) !== target.table) continue;
        for (const column of config.columns) {
          if ([target.match, ...target.clear].includes(column.name) && column.notNull) {
            wrong.push(`${target.table}.${column.name}`);
          }
        }
      }
    }
    assert.deepEqual([...new Set(wrong)], []);
  });

  test("deletes the player row last, after every table found through it", () => {
    assert.equal(REGIONAL_TARGETS.at(-1)?.table, "players");
    const firstByAccount = REGIONAL_TARGETS.findIndex(
      (t) => t.action !== ErasureAction.DeleteByPlayer,
    );
    const lastByPlayer = REGIONAL_TARGETS.map((t) => t.action).lastIndexOf(
      ErasureAction.DeleteByPlayer,
    );
    assert.ok(lastByPlayer < firstByAccount);
  });
});

describe("guardedTables", () => {
  test("is exactly the list migration 0186 attaches the guard to", () => {
    const path = fileURLToPath(
      new URL("../../../../apps/web/drizzle/0186_account_erasures.sql", import.meta.url),
    );
    const sql = readFileSync(path, "utf8");
    const block = sql.match(/FOREACH t IN ARRAY ARRAY\[([\s\S]*?)\]/);
    assert.ok(block, "the migration's table list was not found");
    const listed = [...block[1]!.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
    assert.deepEqual(listed, guardedTables());
  });

  test("guards the player row, so a late write cannot recreate the account", () => {
    assert.ok(guardedTables().includes("players"));
  });
});

describe("unprefixedTable", () => {
  test("strips a region prefix and leaves a global table alone", () => {
    assert.equal(unprefixedTable("asia_player_marks", REGIONS), "player_marks");
    assert.equal(unprefixedTable("mark_records", REGIONS), "mark_records");
  });
});
