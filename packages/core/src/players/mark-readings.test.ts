import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { PortalVehicleMarks } from "@unicum.gg/wargaming";
import { foldPortalMarks, readsUnreadMarks } from "./mark-readings";

const BELIER = 70209;
const TIERS: Record<number, number> = { [BELIER]: 10, 1: 1, 2: 5 };
const tierOf = (tankId: number) => TIERS[tankId] ?? null;

function row(tankId: number, marksOnGun: number, battles: number | null): PortalVehicleMarks {
  return { tankId, marksOnGun, markOfMastery: 0, battles };
}

describe("foldPortalMarks", () => {
  test("keeps a real mark with the battles it was read at", () => {
    const readings = foldPortalMarks([row(BELIER, 3, 112)], tierOf);
    assert.deepEqual(readings?.get(BELIER), { marks: 3, battles: 112 });
  });

  test("an empty answer is no answer, never an empty garage", () => {
    // A blip or an unreadable schema: storing it would zero a good row.
    assert.equal(foldPortalMarks([], tierOf), null);
  });

  test("a garage with no gun from tier V up is a result, not a failure", () => {
    // Read as a failure, such an account was asked about again on every pass.
    const readings = foldPortalMarks([row(1, 2, 2)], tierOf);
    assert.ok(readings);
    assert.equal(readings.size, 0);
  });

  test("drops a value off the 0-3 scale and a vehicle the catalogue lacks", () => {
    const readings = foldPortalMarks(
      [row(BELIER, 7, 112), row(999, 3, 40), row(2, 0, 30)],
      tierOf,
    );
    assert.deepEqual([...(readings ?? [])], [[2, { marks: 0, battles: 30 }]]);
  });
});

describe("readsUnreadMarks", () => {
  test("a page view with no new battles reads an account never read", () => {
    // razboem, EU, 2027-01-01: viewed within the hour after the pipeline's
    // snapshot, so the refresh found nothing new and skipped the portal.
    assert.equal(readsUnreadMarks({ fetchMarks: true, everRead: false }), true);
  });

  test("does not read again an account already read", () => {
    assert.equal(readsUnreadMarks({ fetchMarks: true, everRead: true }), false);
  });

  test("the bulk pipeline never spends the portal", () => {
    assert.equal(readsUnreadMarks({ fetchMarks: false, everRead: false }), false);
  });
});
