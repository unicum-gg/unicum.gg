import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { resolveRefs } from "./resolve-refs";

const components = {
  mode: { type: "string", enum: ["ctf", "comp7"], description: "A battle type." },
  region: { type: "string", enum: ["eu", "na"] },
  loop: { $ref: "#/components/schemas/loop" },
};

describe("resolveRefs", () => {
  test("resolves a reference at the top level, keeping what sits beside it", () => {
    assert.deepStrictEqual(
      resolveRefs({ $ref: "#/components/schemas/region", default: "eu" }, components),
      { type: "string", enum: ["eu", "na"], default: "eu" },
    );
  });

  test("resolves the items of an array", () => {
    // The tournament catalogue's `modes`, which took the chat down.
    assert.deepStrictEqual(
      resolveRefs(
        { type: "array", items: { $ref: "#/components/schemas/mode" }, description: "Only these." },
        components,
      ),
      {
        type: "array",
        items: { type: "string", enum: ["ctf", "comp7"], description: "A battle type." },
        description: "Only these.",
      },
    );
  });

  test("resolves references inside properties and combinators", () => {
    const out = resolveRefs(
      {
        type: "object",
        properties: { region: { $ref: "#/components/schemas/region" } },
        anyOf: [{ $ref: "#/components/schemas/mode" }],
        allOf: [{ $ref: "#/components/schemas/region" }],
      },
      components,
    );
    assert.ok(!JSON.stringify(out).includes("$ref"));
    assert.deepStrictEqual(out.properties, { region: components.region });
  });

  test("drops a reference that names no component", () => {
    assert.deepStrictEqual(
      resolveRefs({ type: "array", items: { $ref: "#/components/schemas/gone", description: "x" } }, components),
      { type: "array", items: { description: "x" } },
    );
  });

  test("stops on a component that names itself", () => {
    assert.doesNotThrow(() => resolveRefs({ $ref: "#/components/schemas/loop" }, components));
  });
});
