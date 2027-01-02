import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { mayScrollTo, openingVehicle, takeOpening } from "./arrival";

describe("mayScrollTo", () => {
  test("refuses Next the scroll into a vehicle's page, in any language or region", () => {
    for (const to of ["/tanks/is-7", "/fr/eu/tanks/is-7", "/na/tanks/is-7/marks"])
      assert.equal(mayScrollTo(to), false, to);
  });

  test("leaves every other destination to Next", () => {
    for (const to of ["/tanks", "/tanks/is-3/vs/is-6", "/tanks/changes", "/eu/players/Straik"])
      assert.equal(mayScrollTo(to), undefined, to);
  });

  test("leaves a link naming an anchor to Next, which scrolls to it", () => {
    assert.equal(mayScrollTo("/tanks/is-7#armour"), undefined);
  });
});

describe("openingVehicle", () => {
  test("an arrival from the catalogue opens at the top, once", () => {
    takeOpening();
    openingVehicle("/tanks", "/tanks/is-7");
    assert.equal(takeOpening(), true);
    assert.equal(takeOpening(), false);
  });

  test("moving within a vehicle, or between two, does not move the page", () => {
    takeOpening();
    openingVehicle("/tanks/is-7", "/tanks/is-7/marks");
    openingVehicle("/tanks/is-7", "/tanks/is-4");
    assert.equal(takeOpening(), false);
  });

  test("leaving for anything else records nothing", () => {
    takeOpening();
    openingVehicle("/tanks/is-7", "/tanks");
    assert.equal(takeOpening(), false);
  });
});
