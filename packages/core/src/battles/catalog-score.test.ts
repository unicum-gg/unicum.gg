import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { PgDialect } from "drizzle-orm/pg-core";
import { BattleCatalogSort } from "@unicum.gg/shared/players/battle-filters";
import { recorderScoreAggregates, storedScoreColumn } from "./catalog-score";

const dialect = new PgDialect();
const render = (sort: BattleCatalogSort) =>
  dialect.sqlToQuery(storedScoreColumn(sort)).sql;

describe("storedScoreColumn", () => {
  test("each order reads the column that recordReplay wrote for it", () => {
    const cases: [BattleCatalogSort, string][] = [
      [BattleCatalogSort.Damage, "lead_damage"],
      [BattleCatalogSort.Xp, "lead_xp"],
      [BattleCatalogSort.Kills, "lead_kills"],
      [BattleCatalogSort.Assist, "lead_assist"],
    ];
    for (const [sort, column] of cases) {
      assert.match(
        render(sort),
        new RegExp(`rr\\.${column}\\b`),
        `${sort} should rank on ${column}`,
      );
    }
  });

  test("every order reads exactly one of the four columns", () => {
    // A `default` branch that silently caught a new order would rank it by
    // damage while the page said otherwise, which is the failure the switch
    // exists to make loud. Asserted over the whole enum rather than the four
    // above, so an order added later shows up here.
    const columns = ["lead_damage", "lead_xp", "lead_kills", "lead_assist"];
    for (const sort of Object.values(BattleCatalogSort)) {
      const rendered = render(sort);
      const matched = columns.filter((c) => rendered.includes(`rr.${c}`));
      assert.equal(matched.length, 1, `${sort} matched ${JSON.stringify(matched)}`);
    }
  });

  test("the score is coalesced, which is what keeps nulls off the top", () => {
    // `ORDER BY x DESC` is `DESC NULLS FIRST` in Postgres, so a recording
    // written before its battle, whose columns stay null until the backfill
    // reaches it, would LEAD every score-ranked page without this. The bug this
    // pins has already shipped once on this project, on the player boards.
    for (const sort of Object.values(BattleCatalogSort)) {
      const rendered = render(sort);
      assert.match(
        rendered,
        /^coalesce\(rr\.lead_[a-z]+, 0\)$/,
        `${sort} must read through coalesce, got ${rendered}`,
      );
    }
  });

  test("it takes no parameters, so it can sit in an ORDER BY and a SELECT", () => {
    // `catalogBattles` renders it twice in one statement, once as `sort_key` in
    // the inner page and once in its ORDER BY. A parameterised fragment would
    // number its placeholders twice and bind them once.
    for (const sort of Object.values(BattleCatalogSort)) {
      assert.deepEqual(dialect.sqlToQuery(storedScoreColumn(sort)).params, []);
    }
  });
});

describe("recorderScoreAggregates", () => {
  const query = dialect.sqlToQuery(recorderScoreAggregates());
  const rendered = query.sql;

  test("every column is a MAX, not the first line found", () => {
    // A respawn mode (Frontline) gives one account several lines, and each
    // order ranks on its own maximum. Reading the first line instead would
    // under-report every respawn battle invisibly, the figure being plausible
    // either way. Asserted on each column's own expression, since the field
    // names cross as bound parameters rather than as literals.
    for (const part of rendered.split(",\n")) {
      for (const piece of part.split(/,(?![^(]*\))/)) {
        const alias = /AS ([a-z]+)/.exec(piece);
        if (!alias) continue;
        assert.ok(
          piece.trimStart().startsWith("max("),
          `${alias[1]} must be aggregated with max, got ${piece.trim()}`,
        );
      }
    }
  });

  test("it names the six figures, in the order the columns read them", () => {
    // The field names are bound parameters, so this is where the composition is
    // actually visible: three plain figures, then the three that make assist.
    assert.deepEqual(query.params, [
      "damage",
      "xp",
      "kills",
      "radio",
      "track",
      "stun",
    ]);
  });

  test("assistance sums its three parts inside one max", () => {
    // Summed BEFORE the max, so the best line is the best TOTAL rather than the
    // best of any one of the three. Outside it, a battle that spotted well on
    // one line and tracked well on another would report both from neither.
    const upToAlias = rendered.slice(0, rendered.indexOf("AS assist"));
    const expression = upToAlias.slice(upToAlias.lastIndexOf("max("));
    assert.equal(
      (expression.match(/\+/g) ?? []).length,
      2,
      `the three parts are added inside the max, got ${expression}`,
    );
    assert.equal(
      (expression.match(/max\(/g) ?? []).length,
      1,
      "one max over the sum, not one per part",
    );
  });

  test("a missing figure reads as zero rather than null", () => {
    // These land in `lead_*`, and the catalogue ranks on them with `coalesce`
    // for the same reason: `ORDER BY x DESC` is NULLS FIRST, so a null would
    // lead the page. Zeroing here also keeps a battle with no stun from
    // nulling the whole assist sum.
    assert.equal(
      (rendered.match(/coalesce\(/g) ?? []).length,
      6,
      "damage, xp, kills, radio, track and stun each read through coalesce",
    );
  });

  test("the lateral alias can be renamed by the caller", () => {
    const other = dialect.sqlToQuery(recorderScoreAggregates("line")).sql;
    assert.ok(other.includes("line->>"), other.slice(0, 80));
    assert.ok(!other.includes("v->>"));
  });

  test("the write and the read name the same four figures", () => {
    // The pair this module exists to keep together: the catalogue ranks on
    // `lead_<x>` and `recordReplay` fills `<x>`, so a column added to one and
    // not the other is a ranking on something nobody writes.
    const written = [...rendered.matchAll(/AS ([a-z]+)/g)].map((m) => m[1]).sort();
    const read = Object.values(BattleCatalogSort)
      .map((s) => dialect.sqlToQuery(storedScoreColumn(s)).sql)
      .map((q) => q.replace(/^coalesce\(rr\.lead_/, "").replace(/, 0\)$/, ""));
    assert.deepEqual(written, ["assist", "damage", "kills", "xp"]);
    for (const column of new Set(read)) {
      assert.ok(written.includes(column), `${column} is ranked on but not written`);
    }
  });
});
