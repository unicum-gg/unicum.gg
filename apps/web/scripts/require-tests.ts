/**
 * Fails when a range of commits changes a source module without a test that
 * imports it moving in the same range.
 *
 *   node apps/web/scripts/require-tests.ts [BASE] [HEAD]   (or `pnpm check:tests`)
 *
 * BASE defaults to origin/main and HEAD to the working tree, so running it
 * with no argument before handing a change back answers "did every module I
 * touched get its test?", committed or not. The CI passes the event's range.
 *
 * **Per module, not per range, and that is the whole point.** Its first
 * version passed as soon as ANY test file moved, so the tanks board shipped
 * (2026-12-30) with one test for the pure fold and nothing for the four
 * modules around it, and the check said green. Now each changed module needs
 * a changed test that IMPORTS it: its co-located `*.test.ts`, or any test,
 * the `tests/perf/` statement counts included, that reaches it by a relative
 * path, `@/`, or a `@unicum.gg/<pkg>/<path>` subpath.
 *
 * What is exempt is said by `exemption`, each with its reason, and is limited
 * to files that hold no decision a unit test could pin. Anything else that
 * truly has nothing to test is waived by name in a commit message or the PR
 * body, `[no-tests] <path or folder>: <reason>`, read by a person. A bare
 * `[no-tests]` naming no path waives nothing any more: one line used to excuse
 * a whole range.
 *
 * Runs on Node's own type stripping, with no install, so the CI job needs no
 * dependencies: erasable syntax only (no enums), node builtins only.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export type ChangedFile = {
  path: string;
  /** The file at HEAD, null when the range deletes it. */
  content: string | null;
  /** The file at BASE, null when the range adds it. */
  before?: string | null;
};

export type Waiver = { prefix: string; reason: string };

export type Verdict = {
  /** Modules that needed a test and have one, with the test that covers them. */
  covered: Array<{ path: string; by: string }>;
  exempt: Array<{ path: string; reason: string }>;
  waived: Array<{ path: string; reason: string }>;
  /** Modules that needed a test and have none: a non-empty list fails. */
  missing: string[];
  /** `[no-tests]` lines naming no path, reported so the author fixes them. */
  bareWaivers: string[];
};

/** Code a test could cover: TS or JS under a package's src or scripts, or the
 * web's config. */
export function isSource(path: string): boolean {
  return (
    /^((apps|packages)\/[^/]+\/(src|scripts)|apps\/web\/config)\/.*\.(ts|tsx|mts|js|mjs)$/.test(path) &&
    !isTest(path) &&
    !/(\.generated\.|\/generated\/|\.d\.ts$)/.test(path)
  );
}

export function isTest(path: string): boolean {
  return /\.test\.(ts|tsx)$/.test(path) || path.startsWith("apps/web/tests/");
}

/** Comments out, so a doc block mentioning `=>` is not read as code. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/**
 * Why a changed source file needs no test of its own, or null when it does.
 * Every entry is a file with no decision in it, or one whose decisions this
 * project's conventions put somewhere else that IS checked.
 */
export function exemption(
  path: string,
  content: string | null,
  before: string | null = null,
): string | null {
  if (content === null) return "deleted";
  if (before !== null && codeOf(before) === codeOf(content)) return "comments or whitespace only";
  if (path.endsWith(".tsx")) {
    return "React component: no unit test exists for one here, so its logic belongs in a .ts beside it";
  }
  if (path.endsWith("/schema.api.ts")) return "OpenAPI response schema";
  if (path.startsWith("packages/shared/src/db/schema/")) return "drizzle table definition";
  if (/\/app\/.*\/route\.ts$/.test(path)) {
    return "route handler: a thin adapter whose decisions live in a tested module";
  }
  if (/^apps\/[^/]+\/src\/scripts\//.test(path)) return "one-shot CLI wrapper";
  const code = stripComments(content);
  const logic =
    /\bfunction\b|=>|\bclass\s+\w/.test(code) ||
    /\b(const|let|var)\s+[\w{}\[\], ]+(\s*:[^=;]+)?\s*=/.test(code);
  if (!logic) return "declarations only (types and re-exports)";
  return null;
}

/** The code alone, comments and whitespace out, to tell an edit to the prose
 * around a module from an edit to what it does. */
function codeOf(source: string): string {
  return stripComments(source).replace(/\s+/g, "");
}

/** A module path with its extension and a trailing `/index` removed. */
export function moduleStem(path: string): string {
  return path.replace(/\.(ts|tsx|mts|js|mjs)$/, "").replace(/\/index$/, "");
}

function normalise(path: string): string {
  const out: string[] = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
}

const PACKAGE_ROOTS: Record<string, string> = {
  core: "packages/core/src",
  shared: "packages/shared/src",
  wargaming: "packages/wargaming/src",
  sdk: "packages/sdk/src",
};

/** Where an import specifier written in `from` points, as a module stem, or
 * null for one that names no file of this repository (a package's barrel, a
 * dependency). */
export function resolveImport(from: string, specifier: string): string | null {
  if (specifier.startsWith("./") || specifier.startsWith("../")) {
    const dir = from.split("/").slice(0, -1).join("/");
    return moduleStem(normalise(`${dir}/${specifier}`));
  }
  if (specifier.startsWith("@/")) {
    return moduleStem(normalise(`apps/web/src/${specifier.slice(2)}`));
  }
  const pkg = /^@unicum\.gg\/([^/]+)\/(.+)$/.exec(specifier);
  if (pkg && PACKAGE_ROOTS[pkg[1]]) {
    return moduleStem(normalise(`${PACKAGE_ROOTS[pkg[1]]}/${pkg[2]}`));
  }
  return null;
}

/** Every module a test file imports, static or dynamic. */
export function importsOf(path: string, content: string): string[] {
  const stems = new Set<string>();
  const pattern = /(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g;
  for (const match of content.matchAll(pattern)) {
    const stem = resolveImport(path, match[1]);
    if (stem) stems.add(stem);
  }
  return [...stems];
}

/** `[no-tests] <path>: <reason>` lines. A line naming no path is returned
 * apart, since it waives nothing. */
export function parseWaivers(messages: string): { waivers: Waiver[]; bare: string[] } {
  const waivers: Waiver[] = [];
  const bare: string[] = [];
  for (const line of messages.split("\n")) {
    const at = line.indexOf("[no-tests]");
    if (at === -1) continue;
    const rest = line.slice(at + "[no-tests]".length).trim();
    const named = /^(\S+?):\s+(\S.*)$/.exec(rest);
    if (named && /[/.]/.test(named[1])) {
      waivers.push({ prefix: named[1].replace(/^\.\//, ""), reason: named[2] });
    } else {
      bare.push(line.trim());
    }
  }
  return { waivers, bare };
}

export function decide(changed: ChangedFile[], messages: string): Verdict {
  const { waivers, bare } = parseWaivers(messages);
  const coverage = new Map<string, string>();
  for (const file of changed) {
    if (!isTest(file.path) || file.content === null) continue;
    for (const stem of importsOf(file.path, file.content)) {
      if (!coverage.has(stem)) coverage.set(stem, file.path);
    }
  }

  const verdict: Verdict = { covered: [], exempt: [], waived: [], missing: [], bareWaivers: bare };
  for (const file of changed) {
    if (!isSource(file.path)) continue;
    const reason = exemption(file.path, file.content, file.before ?? null);
    if (reason) {
      verdict.exempt.push({ path: file.path, reason });
      continue;
    }
    const by = coverage.get(moduleStem(file.path));
    if (by) {
      verdict.covered.push({ path: file.path, by });
      continue;
    }
    const waiver = waivers.find((w) => file.path.startsWith(w.prefix));
    if (waiver) {
      verdict.waived.push({ path: file.path, reason: waiver.reason });
      continue;
    }
    verdict.missing.push(file.path);
  }
  return verdict;
}

function git(args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

/** A file as it stands at a revision, null where it does not exist. */
function show(rev: string, path: string): string | null {
  try {
    return execFileSync("git", ["show", `${rev}:${path}`], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return null;
  }
}

function readRange(base: string, head: string | undefined): { changed: ChangedFile[]; messages: string } {
  const lines = (text: string) => text.split("\n").filter(Boolean);
  if (head) {
    const paths = lines(git(["diff", "--name-only", base, head]));
    return {
      changed: paths.map((path) => ({
        path,
        content: show(head, path),
        before: show(base, path),
      })),
      messages: git(["log", "--format=%B", `${base}..${head}`]),
    };
  }
  const paths = [
    ...new Set([
      ...lines(git(["diff", "--name-only", base])),
      ...lines(git(["ls-files", "--others", "--exclude-standard"])),
    ]),
  ];
  return {
    changed: paths.map((path) => ({
      path,
      content: existsSync(path) ? readFileSync(path, "utf8") : null,
      before: show(base, path),
    })),
    messages: git(["log", "--format=%B", `${base}..HEAD`]),
  };
}

function main(): void {
  const [target = "origin/main", head] = process.argv.slice(2);
  process.chdir(git(["rev-parse", "--show-toplevel"]).trim());
  // Measured from where the work FORKED, never from the target's tip: once
  // main has moved on, diffing against its tip charges this work with every
  // change landed upstream since, as though it had reverted them (found by the
  // hook itself, refusing a commit over a module nobody here had touched).
  let base = target;
  try {
    base = git(["merge-base", target, head ?? "HEAD"]).trim() || target;
  } catch {
    // Unrelated histories or a missing ref: fall back to the target itself.
  }
  const range = readRange(base, head);
  const verdict = decide(range.changed, `${range.messages}\n${process.env.PR_BODY ?? ""}`);

  const list = (title: string, rows: string[]) => {
    if (rows.length === 0) return;
    console.log(title);
    for (const row of rows) console.log(`  ${row}`);
  };
  list("Covered:", verdict.covered.map((c) => `${c.path}  <- ${c.by}`));
  list("Exempt:", verdict.exempt.map((e) => `${e.path}  (${e.reason})`));
  list("Waived:", verdict.waived.map((w) => `${w.path}  (${w.reason})`));
  if (verdict.bareWaivers.length > 0) {
    list("[no-tests] lines naming no path, which waive nothing:", verdict.bareWaivers);
  }
  if (verdict.missing.length === 0) {
    console.log(verdict.covered.length + verdict.exempt.length + verdict.waived.length === 0
      ? "No source change in range, nothing to require."
      : "Every changed module has its test.");
    return;
  }
  console.log();
  list("Changed with no test importing them:", verdict.missing);
  console.log();
  console.log("Each needs a changed *.test.ts that imports it, co-located (see the Tests");
  console.log("section of AGENTS.md), or a tests/perf statement count for a loader. If one");
  console.log("truly has nothing to test, waive it by name in a commit message or the PR");
  console.log("body: `[no-tests] <path or folder>: <reason>`.");
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
