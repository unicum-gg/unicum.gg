import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { deriveToolNames } from "./tool-names";
import { ALL_TOOL_DEFS } from "./tools";

describe("deriveToolNames", () => {
  test("drops the region, which almost every route carries", () => {
    assert.deepEqual(deriveToolNames(["get-{region}-players-top"]), ["players_top"]);
  });

  test("keeps every other path param, so two routes never collapse into one", () => {
    assert.deepEqual(
      deriveToolNames(["get-{region}-tanks", "get-{region}-tanks-{slug}"]),
      ["tanks", "tanks_by_slug"],
    );
  });

  test("keeps the region where dropping it would collide", () => {
    // The replay catalogue is read across every server at once, so `/battles`
    // sits beside `/{region}/battles` and both wanted the name `battles`. The
    // MCP server throws on the second registration, which took an image build
    // down before this existed.
    assert.deepEqual(
      deriveToolNames(["get-battles", "get-{region}-battles"]),
      ["battles", "by_region_battles"],
    );
  });

  test("decides a collision the same way whichever order it reads them in", () => {
    assert.deepEqual(
      deriveToolNames(["get-{region}-battles", "get-battles"]),
      ["by_region_battles", "battles"],
    );
  });

  test("leaves a name alone when nothing else wants it", () => {
    assert.deepEqual(deriveToolNames(["get-health", "get-rates"]), ["health", "rates"]);
  });
});

describe("the catalogue the MCP server registers", () => {
  test("names every documented route once", () => {
    // The assertion this file exists for. The catalogue is built at module
    // load, so a collision only showed during `next build`, several minutes
    // into an image that then failed: `pnpm typecheck` and `pnpm test` never
    // execute it. Reading it here turns that into a test.
    const names = ALL_TOOL_DEFS.map((def) => def.name);
    const seen = new Map<string, string[]>();
    for (const def of ALL_TOOL_DEFS) {
      seen.set(def.name, [...(seen.get(def.name) ?? []), def.path]);
    }
    const clashes = [...seen].filter(([, paths]) => paths.length > 1);
    assert.deepEqual(clashes, [], `duplicate tool names: ${JSON.stringify(clashes)}`);
    assert.equal(new Set(names).size, names.length);
  });

  test("gives the pooled replay catalogue and its regional view their own names", () => {
    const byPath = new Map(ALL_TOOL_DEFS.map((def) => [def.path, def.name]));
    assert.notEqual(byPath.get("/battles"), undefined);
    assert.notEqual(byPath.get("/{region}/battles"), undefined);
    assert.notEqual(byPath.get("/battles"), byPath.get("/{region}/battles"));
  });
});
