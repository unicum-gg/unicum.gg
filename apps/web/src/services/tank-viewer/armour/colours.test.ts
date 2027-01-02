import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { ink, readableOn, OUTCOME, RAMP } from "./colours";

describe("ink", () => {
  test("pads a colour into a six-digit CSS hex", () => {
    assert.equal(ink(0x00ff00), "#00ff00");
    assert.equal(ink(0), "#000000");
  });
});

describe("readableOn", () => {
  test("pure green takes dark text, which a channel average got wrong", () => {
    assert.equal(readableOn(0x00ff00), "#101010");
  });

  test("black and white take the opposite", () => {
    assert.equal(readableOn(0x000000), "#ffffff");
    assert.equal(readableOn(0xffffff), "#101010");
  });

  test("every swatch the readout can paint gets one of the two", () => {
    for (const colour of [...Object.values(RAMP), ...Object.values(OUTCOME).map((o) => o.colour)])
      assert.match(readableOn(colour), /^#(101010|ffffff)$/);
  });
});
