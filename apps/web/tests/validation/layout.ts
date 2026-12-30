import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test, { describe } from "node:test";

/**
 * Where a test may live, what it may be written with, and how it is run.
 *
 * Two kinds of test exist here and nothing else (AGENTS.md, Tests):
 *
 * - a unit test is `foo.test.ts` beside `foo.ts`, under a package's `src/` or
 *   `scripts/` (or the web's `config/`), written with `node:test` and `node:assert`, run by that
 *   package's one `test` script;
 * - a suite that needs more than code (a database, a server, the whole tree)
 *   is a folder of `apps/web/tests/`, run by its own `test:<folder>` script.
 *
 * Without a check, every author invents a third way: a `__tests__/` folder,
 * a `.spec.ts`, a framework pulled in for one file, a script that prints and
 * exits. Each of those either never runs in CI or runs somewhere nobody looks,
 * and a test nobody runs is a regression waiting with a green tick beside it.
 * So the rules below are checked over every file git knows, untracked ones
 * included, and any break fails the suite.
 */

const ROOT = path.resolve(__dirname, "../../../..");
const WEB_TESTS = "apps/web/tests/";

/** The one `test` script per package. A package that runs its tests any other
 * way silently skips the files the convention says it holds. */
const UNIT_TEST_SCRIPT = 'tsx --test "src/**/*.test.ts"';
const WEB_TEST_SCRIPT =
  'tsx --test tests/index.ts "src/**/*.test.ts" "scripts/**/*.test.ts" "config/**/*.test.ts"';
const ROOT_TEST_SCRIPT = "pnpm -r test";

/** Folders of `apps/web/tests/` that are not a suite of their own: the
 * validation suite is what `test` runs through `tests/index.ts`, and `utils`
 * holds the helpers the perf and load suites share. */
const NON_SUITE_FOLDERS = new Set(["validation", "utils"]);

/** Test frameworks the project does not use. `node:test` covers everything a
 * unit test needs, and a second runner is a second set of tests CI never sees. */
const FOREIGN_FRAMEWORKS =
  /^(vitest|jest|@jest\/.*|mocha|chai|chai-.*|uvu|ava|tap|sinon|jasmine|@testing-library\/.*)$/;

/** A package's source and scripts, plus the web's `config/`, which holds the
 * Next config keys and the ISR cache handler and is code like any other. */
const UNIT_LOCATION = /^((apps|packages)\/[^/]+\/(src|scripts)|apps\/web\/config)\//;

function trackedFiles(): string[] {
  const out = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard"],
    { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  return out
    .split("\n")
    .filter(Boolean)
    .filter((file) => fs.existsSync(path.join(ROOT, file)));
}

function read(file: string): string {
  return fs.readFileSync(path.join(ROOT, file), "utf8");
}

type PackageJson = {
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

function packageJsons(files: string[]): Map<string, PackageJson> {
  const out = new Map<string, PackageJson>();
  for (const file of files)
    if (file === "package.json" || /^(apps|packages)\/[^/]+\/package\.json$/.test(file))
      out.set(file, JSON.parse(read(file)) as PackageJson);
  return out;
}

/** Every rule, as one list of human-readable breaks. Exported so a rule can be
 * exercised on a made-up file list without touching the tree. */
export function layoutViolations(
  files: string[],
  contentOf: (file: string) => string,
  packages: Map<string, PackageJson>,
): string[] {
  const broken: string[] = [];

  for (const file of files) {
    const name = path.basename(file);
    if (/\.spec\.[cm]?[jt]sx?$/.test(name))
      broken.push(`${file}: name a test foo.test.ts, never .spec`);
    if (/(^|\/)__tests?__\//.test(file))
      broken.push(`${file}: no __tests__ folder, a test sits beside the file it tests`);
    if (/^tests?\//.test(file) || (/^(apps|packages)\/[^/]+\/tests?\//.test(file) && !file.startsWith(WEB_TESTS)))
      broken.push(`${file}: the only tests folder is apps/web/tests, for suites that need a database or a server`);
    if (/(^|\/)__fixtures__\//.test(file) && !UNIT_LOCATION.test(file))
      broken.push(`${file}: fixtures sit in __fixtures__ beside the test that reads them, under src/ or scripts/`);

    if (/\.test\.[cm]?[jt]sx?$/.test(name) && !file.startsWith(WEB_TESTS)) {
      if (!name.endsWith(".test.ts"))
        broken.push(`${file}: only *.test.ts is picked up by the test script, this file never runs`);
      else if (!UNIT_LOCATION.test(file))
        broken.push(`${file}: a unit test lives under a package's src/ or scripts/ (or apps/web/config), beside what it tests`);
      else {
        const source = contentOf(file);
        if (!/from\s+["']node:test["']/.test(source))
          broken.push(`${file}: write unit tests with node:test`);
        if (!/\b(test|it)\s*\(/.test(source))
          broken.push(`${file}: declares no test, so it asserts nothing`);
        if (/\bprocess\.exit\s*\(/.test(source))
          broken.push(`${file}: a test fails through assert, never process.exit`);
        for (const [, spec] of source.matchAll(/(?:from\s+|import\s*\(\s*|require\s*\(\s*)["']([^"']+)["']/g))
          if (FOREIGN_FRAMEWORKS.test(spec))
            broken.push(`${file}: imports ${spec}, the project tests with node:test and node:assert only`);
      }
    }

    if (/(^|\/)index\.ts$/.test(file) && UNIT_LOCATION.test(file)) {
      if (/from\s+["']\.\/testing(\/[^"']*)?["']/.test(contentOf(file)))
        broken.push(`${file}: test helpers in src/testing are never re-exported by a barrel`);
    }
  }

  const suiteFolders = new Set(
    files
      .filter((file) => file.startsWith(WEB_TESTS))
      .map((file) => file.slice(WEB_TESTS.length).split("/"))
      .filter((parts) => parts.length > 1)
      .map((parts) => parts[0]),
  );

  for (const [file, pkg] of packages) {
    const scripts = pkg.scripts ?? {};
    const isRoot = file === "package.json";
    const isWeb = file === "apps/web/package.json";
    const expected = isRoot ? ROOT_TEST_SCRIPT : isWeb ? WEB_TEST_SCRIPT : UNIT_TEST_SCRIPT;
    if (scripts.test !== expected)
      broken.push(`${file}: the test script must be \`${expected}\``);

    for (const [name, command] of Object.entries(scripts)) {
      if (!name.startsWith("test:")) continue;
      const suite = name.slice("test:".length);
      if (!isWeb)
        broken.push(`${file}: ${name} is not allowed, a suite is a folder of apps/web/tests with its test:<folder> script`);
      else if (!suiteFolders.has(suite) || !command.includes(`tests/${suite}/`))
        broken.push(`${file}: ${name} must run the suite in tests/${suite}/`);
    }

    for (const dep of [...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})])
      if (FOREIGN_FRAMEWORKS.test(dep))
        broken.push(`${file}: depends on ${dep}, the project tests with node:test and node:assert only`);
  }

  const webScripts = packages.get("apps/web/package.json")?.scripts ?? {};
  for (const folder of suiteFolders)
    if (!NON_SUITE_FOLDERS.has(folder) && !webScripts[`test:${folder}`])
      broken.push(`${WEB_TESTS}${folder}: a suite folder needs its test:${folder} script in apps/web/package.json, or nothing runs it`);

  return broken;
}

export function layoutTests() {
  describe("Test layout", () => {
    test("every test sits where the project's test scripts run it", () => {
      const files = trackedFiles();
      assert.deepStrictEqual(
        layoutViolations(files, read, packageJsons(files)),
        [],
        "See the Tests section of AGENTS.md for where a test lives and how it is written.",
      );
    });

    test("the check itself catches each kind of break", () => {
      const pkgs = new Map<string, PackageJson>([
        ["package.json", { scripts: { test: ROOT_TEST_SCRIPT } }],
        ["apps/web/package.json", { scripts: { test: WEB_TEST_SCRIPT, "test:e2e": "tsx --test tests/e2e/index.ts" } }],
        ["packages/core/package.json", { scripts: { test: "vitest" }, devDependencies: { vitest: "1" } }],
      ]);
      const sources: Record<string, string> = {
        "packages/core/src/a.test.ts": 'import { test } from "node:test";\ntest("x", () => {});',
        "packages/core/src/b.test.ts": 'import { expect } from "vitest";\nexpect(1);',
      };
      const files = [
        "packages/core/src/a.test.ts",
        "packages/core/src/b.test.ts",
        "packages/core/src/c.spec.ts",
        "packages/core/src/__tests__/d.ts",
        "packages/core/tests/e.ts",
        "packages/core/src/f.test.tsx",
        "apps/web/tests/orphan/index.ts",
      ];
      const broken = layoutViolations(files, (f) => sources[f] ?? "", pkgs);
      const about = (fragment: string) => broken.some((line) => line.includes(fragment));
      assert.ok(!broken.some((line) => line.startsWith("packages/core/src/a.test.ts")), "a well-formed test passes");
      assert.ok(about("b.test.ts: write unit tests with node:test"));
      assert.ok(about("b.test.ts: declares no test"));
      assert.ok(about("b.test.ts: imports vitest"));
      assert.ok(about("c.spec.ts"));
      assert.ok(about("__tests__/d.ts"));
      assert.ok(about("packages/core/tests/e.ts"));
      assert.ok(about("f.test.tsx: only *.test.ts"));
      assert.ok(about("packages/core/package.json: the test script must be"));
      assert.ok(about("depends on vitest"));
      assert.ok(about("test:e2e must run the suite in tests/e2e/"));
      assert.ok(about("apps/web/tests/orphan: a suite folder needs its test:orphan script"));
    });
  });
}
