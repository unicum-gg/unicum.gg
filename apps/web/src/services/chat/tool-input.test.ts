import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { ALL_TOOL_DEFS } from "../mcp/tools";
import { apiToolInputSchema } from "./tool-input";

describe("apiToolInputSchema", () => {
  /**
   * Every documented GET is a chat tool, and every tool's schema is built on
   * each question. One that cannot be built took the whole chat down for two
   * days: the tournament catalogue's `modes` was an array whose items were a
   * `$ref`, left unresolved, and `z.fromJSONSchema` threw "Reference not
   * found" on every request from 2026-12-30 to 2027-01-01.
   */
  test("builds the input schema of every documented endpoint", () => {
    const broken: string[] = [];
    for (const def of ALL_TOOL_DEFS) {
      try {
        apiToolInputSchema(def.inputSchema);
      } catch (err) {
        broken.push(`${def.path}: ${(err as Error).message}`);
      }
    }
    assert.deepStrictEqual(broken, []);
  });

  test("leaves no $ref in a tool's input schema", () => {
    // A tool's schema travels alone, without the spec's components.
    const dangling = ALL_TOOL_DEFS.filter((def) => JSON.stringify(def.inputSchema).includes('"$ref"'))
      .map((def) => def.path);
    assert.deepStrictEqual(dangling, []);
  });

  test("refuses an argument outside the documented values", async () => {
    const schema = apiToolInputSchema({
      type: "object",
      properties: { modes: { type: "array", items: { type: "string", enum: ["ctf", "comp7"] } } },
    });
    assert.equal((await schema.validate?.({ modes: ["comp7"] }))?.success, true);
    assert.equal((await schema.validate?.({ modes: ["rampage"] }))?.success, false);
  });
});
