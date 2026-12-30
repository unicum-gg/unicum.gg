import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  decide,
  exemption,
  isSource,
  parseWaivers,
  resolveImport,
} from "./require-tests";

const LOGIC = "export function f(x: number) {\n  return x + 1\n}\n";

describe("resolveImport", () => {
  test("relative, @/ and package subpaths name a module of this repository", () => {
    assert.equal(
      resolveImport("packages/core/src/players/a.test.ts", "./tanks-board-rows"),
      "packages/core/src/players/tanks-board-rows",
    );
    assert.equal(
      resolveImport("packages/shared/src/players/a.test.ts", "../constants/tanks-board"),
      "packages/shared/src/constants/tanks-board",
    );
    assert.equal(
      resolveImport("apps/web/tests/perf/x.ts", "@/services/players/tanks-board-params"),
      "apps/web/src/services/players/tanks-board-params",
    );
    assert.equal(
      resolveImport("apps/web/tests/perf/x.ts", "@unicum.gg/core/players/tanks-board"),
      "packages/core/src/players/tanks-board",
    );
  });

  test("a barrel or a dependency names no module, so it covers nothing", () => {
    assert.equal(resolveImport("a/b.test.ts", "@unicum.gg/shared"), null);
    assert.equal(resolveImport("a/b.test.ts", "node:test"), null);
  });
});

describe("exemption", () => {
  test("files with no decision in them need no test", () => {
    assert.ok(exemption("apps/web/src/components/x.tsx", LOGIC));
    assert.ok(exemption("apps/web/src/app/api/[region]/x/route.ts", LOGIC));
    assert.ok(exemption("apps/web/src/app/api/x/schema.api.ts", LOGIC));
    assert.ok(exemption("packages/shared/src/db/schema/x.ts", LOGIC));
    assert.ok(exemption("packages/shared/src/x/index.ts", 'export * from "./a";\nexport type { B } from "./b";\n'));
    assert.ok(exemption("packages/core/src/x.ts", null));
  });

  test("an edit to the comments alone needs no test", () => {
    assert.ok(exemption("packages/core/src/x.ts", `// new words\n${LOGIC}`, LOGIC));
  });

  test("a module with logic needs one, a doc block mentioning an arrow notwithstanding", () => {
    assert.equal(exemption("packages/core/src/x.ts", LOGIC), null);
    assert.equal(exemption("packages/core/src/x.ts", "/** a => b */\nexport const A = 1\n"), null);
    assert.equal(exemption("packages/core/src/x.ts", LOGIC, "export function f() {}\n"), null);
  });
});

describe("isSource", () => {
  test("tests, generated files and declarations are not sources", () => {
    assert.equal(isSource("packages/core/src/a.ts"), true);
    assert.equal(isSource("packages/core/src/a.test.ts"), false);
    assert.equal(isSource("apps/web/src/a.generated.ts"), false);
    assert.equal(isSource("apps/web/src/locales/generated/en.ts"), false);
    assert.equal(isSource("AGENTS.md"), false);
  });
});

describe("parseWaivers", () => {
  test("a waiver names the path it excuses, and a bare one excuses nothing", () => {
    const { waivers, bare } = parseWaivers(
      "✨ add x\n\n[no-tests] packages/core/src/cron/: wiring only\n[no-tests] copy edit\n",
    );
    assert.deepEqual(waivers, [{ prefix: "packages/core/src/cron/", reason: "wiring only" }]);
    assert.deepEqual(bare, ["[no-tests] copy edit"]);
  });
});

describe("decide", () => {
  // The tanks board's first commit: one test for the fold, four modules
  // beside it with none, and the old check answered green.
  test("one test in the range no longer excuses every module beside it", () => {
    const verdict = decide(
      [
        { path: "packages/shared/src/players/tank-counts.ts", content: LOGIC },
        {
          path: "packages/shared/src/players/tank-counts.test.ts",
          content: 'import { buildPlayerTankCounts } from "./tank-counts";\n',
        },
        { path: "packages/core/src/players/tanks-board.ts", content: LOGIC },
      ],
      "",
    );
    assert.deepEqual(verdict.missing, ["packages/core/src/players/tanks-board.ts"]);
    assert.equal(verdict.covered[0].path, "packages/shared/src/players/tank-counts.ts");
  });

  test("a perf test importing a loader covers it", () => {
    const verdict = decide(
      [
        { path: "packages/core/src/players/tanks-board.ts", content: LOGIC },
        {
          path: "apps/web/tests/perf/tanks-board.ts",
          content: 'import { getTanksBoard } from "@unicum.gg/core/players/tanks-board";\n',
        },
      ],
      "",
    );
    assert.deepEqual(verdict.missing, []);
  });

  test("a waiver excuses the paths it names and no other", () => {
    const verdict = decide(
      [
        { path: "packages/core/src/cron/a.ts", content: LOGIC },
        { path: "packages/core/src/players/b.ts", content: LOGIC },
      ],
      "[no-tests] packages/core/src/cron/: scheduling only",
    );
    assert.deepEqual(verdict.waived.map((w) => w.path), ["packages/core/src/cron/a.ts"]);
    assert.deepEqual(verdict.missing, ["packages/core/src/players/b.ts"]);
  });
});
