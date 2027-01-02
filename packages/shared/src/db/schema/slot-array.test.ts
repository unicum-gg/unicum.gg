import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Region } from "@unicum.gg/wargaming";
import { battleLoadoutsByRegion } from "./battle-loadouts";
import { parseSlotArray, serializeSlotArray } from "./slot-array";

// What Postgres sends for `{camouflageNet_tier2,stereoscope_tier2,NULL}`: a
// third slot left free, which is how battle 2321797341342652760 on EU came out
// of the battle page as an item called "NULL" with a broken picture.
const FREE_THIRD_SLOT = "{camouflageNet_tier2,stereoscope_tier2,NULL}";

describe("parseSlotArray", () => {
  test("reads an unquoted NULL as a free slot", () => {
    assert.deepEqual(parseSlotArray(FREE_THIRD_SLOT), [
      "camouflageNet_tier2",
      "stereoscope_tier2",
      null,
    ]);
  });

  test("keeps a quoted \"NULL\" as the text it is", () => {
    assert.deepEqual(parseSlotArray('{"NULL",null,NULL}'), ["NULL", null, null]);
  });

  test("keeps the slot order when the free slot comes first", () => {
    assert.deepEqual(parseSlotArray("{NULL,NULL,rammer_tier2}"), [null, null, "rammer_tier2"]);
  });

  test("unescapes quoted elements", () => {
    assert.deepEqual(parseSlotArray('{"a,b","say \\"hi\\"","back\\\\slash"}'), [
      "a,b",
      'say "hi"',
      "back\\slash",
    ]);
  });

  test("reads the empty array", () => {
    assert.deepEqual(parseSlotArray("{}"), []);
  });

  test("reads a free slot in an array the driver already split", () => {
    // What postgres.js hands over for the literal above: split, quotes gone,
    // the free slot left as the text "NULL".
    assert.deepEqual(parseSlotArray(["a", "NULL", null]), ["a", null, null]);
  });
});

describe("serializeSlotArray", () => {
  test("writes a free slot as NULL and every item quoted", () => {
    assert.equal(serializeSlotArray(["a", null, 'b"c']), '{"a",NULL,"b\\"c"}');
  });

  test("round-trips through the literal parser", () => {
    const slots = ["camouflageNet_tier2", null, "NULL", "a,b\\c"];
    assert.deepEqual(parseSlotArray(serializeSlotArray(slots)), slots);
  });
});

describe("battle loadout slot columns", () => {
  const table = battleLoadoutsByRegion[Region.EU];
  for (const [name, column] of [
    ["opt_devices", table.optDevices],
    ["boosters", table.boosters],
    ["consumables", table.consumables],
  ] as const) {
    test(`${name} reads a free slot back as null, as a literal`, () => {
      assert.deepEqual(column.mapFromDriverValue(FREE_THIRD_SLOT), [
        "camouflageNet_tier2",
        "stereoscope_tier2",
        null,
      ]);
    });

    test(`${name} reads a free slot back as null, as postgres.js splits it`, () => {
      assert.deepEqual(
        column.mapFromDriverValue(["camouflageNet_tier2", "stereoscope_tier2", "NULL"]),
        ["camouflageNet_tier2", "stereoscope_tier2", null],
      );
    });

    test(`${name} is still a text[] column`, () => {
      assert.equal(column.getSQLType(), "text[]");
    });
  }
});
