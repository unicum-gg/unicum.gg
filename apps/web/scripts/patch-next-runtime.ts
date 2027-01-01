// Re-applies `patches/next@16.4.6.patch` to the files that actually run.
//
// That patch moves Next's fetch-cache size probe behind the three flags that
// decide whether anything reads it. It edits
// `dist/server/lib/incremental-cache/index.js`, and the server never loads that
// file: the App Router runs out of `dist/compiled/next-server/*.runtime.prod.js`,
// bundles that carry their OWN copy of the incremental cache. So the patch has
// been landed and inert since 2026-11-24, and the cost it describes was still
// being paid on every render. Measured on the standalone build, per render,
// with the bytes counted at the call itself:
//
//   /eu/players/Don_Padlo/tanks/is-7   849kb of HTML   2,256kb stringified
//   /eu/players/Don_Padlo/tanks        825kb           2,035kb
//   /eu/players/Don_Padlo              525kb           1,292kb
//   /eu/clans/FAME                     557kb           1,233kb
//   /eu/tanks/is-7                     702kb           1,677kb
//   /players                           514kb           1,013kb
//
// Two to two and a half times the page's own weight, serialized and thrown
// away, on every ISR page the site serves. `data` holds the RSC payload as a
// Buffer, and `JSON.stringify` walks a Buffer through `Buffer.toJSON` into one
// JS number per byte, which is where the multiple comes from. The only reader
// of the result is a branch requiring `!this.hasCustomCacheHandler`, and
// `next.config.ts` always names one, so the length could never be read. A/B on
// the vehicle record, alternating with a restart each pass, 20 renders a pass:
// 188ms of CPU per render against 175ms, four of five pairs favourable.
//
// So this is a reordering rather than a behaviour change, and the same one the
// patch file already documents: the three cheap flags are tested first, and the
// bytes are only counted for the fetch-cache entries the limit can actually
// reject. None of the operands has a side effect, and the message still reads
// the length because the assignment happens in the condition that precedes it.
//
// It is a script rather than a bigger patch file because the bundles are single
// minified lines of tens of thousands of characters: a diff of them would run to
// hundreds of kilobytes that no reviewer can read, and every Next upgrade would
// mean regenerating it by hand. The patch file stays as the readable statement
// of what is being done and why; this re-states it where the code runs.
//
// The patch file is also what keeps the two honest: `pnpm install` fails when
// upstream's source no longer matches it, and this script fails when upstream's
// bundles no longer match it, so a Next upgrade cannot quietly drop either half.
import { createRequire } from "node:module";
import { readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/**
 * The probe as the bundlers emit it, with the names they happen to have minified
 * it to. Backreferences tie the three together, so a coincidental
 * `JSON.stringify(x).length` elsewhere in two megabytes of bundle cannot match:
 * the same identifier has to be the one compared against the limit, and the same
 * context object has to carry both flags.
 */
const PROBE =
  /let (\w+)=JSON\.stringify\((\w+)\)\.length;if\((\w+)\.fetchCache&&\1>2097152&&!this\.hasCustomCacheHandler&&!\3\.isImplicitBuildTimeCache\)\{/g;

/** The same site once this script has moved it, which is how a re-run knows. */
const REWRITTEN =
  /let (\w+)=0;if\((\w+)\.fetchCache&&!this\.hasCustomCacheHandler&&!\2\.isImplicitBuildTimeCache&&\(\1=JSON\.stringify\(\w+\)\.length\)>2097152\)\{/;

/** Move the size probe behind the flags that decide whether anything reads it. */
export function deferSizeProbe(source: string): string {
  return source.replace(
    PROBE,
    (_match, size: string, data: string, ctx: string) =>
      `let ${size}=0;if(${ctx}.fetchCache&&!this.hasCustomCacheHandler&&!${ctx}.isImplicitBuildTimeCache&&(${size}=JSON.stringify(${data}).length)>2097152){`,
  );
}

/** Whether `source` already carries the deferred form. */
export function hasDeferredSizeProbe(source: string): boolean {
  return REWRITTEN.test(source);
}

/**
 * Production runtimes only.
 *
 * In development the same branch throws rather than warns, which is a signal a
 * developer is meant to get, and `next dev` is not what this is about. Leaving
 * the dev bundles alone keeps the change to the thing being measured.
 */
function runtimeFiles(dir: string): string[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith(".runtime.prod.js"))
    .sort();
}

/**
 * Written by replacing the file rather than truncating it.
 *
 * pnpm hard-links a package's files from its content-addressed store, so
 * writing in place can edit the bytes every other project on the machine reads.
 * A patched package gets a copy of its own today (measured: one link), but that
 * is pnpm's business and not a thing to depend on.
 */
function replaceFile(path: string, contents: string): void {
  unlinkSync(path);
  writeFileSync(path, contents);
}

function main(): void {
  const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
  const require = createRequire(join(webRoot, "package.json"));
  const nextRoot = dirname(require.resolve("next/package.json"));
  const dir = join(nextRoot, "dist", "compiled", "next-server");

  let patched = 0;
  let already = 0;
  for (const name of runtimeFiles(dir)) {
    const path = join(dir, name);
    const source = readFileSync(path, "utf8");
    const out = deferSizeProbe(source);
    if (out !== source) {
      replaceFile(path, out);
      patched++;
      continue;
    }
    if (hasDeferredSizeProbe(source)) already++;
  }

  if (patched === 0 && already === 0) {
    throw new Error(
      [
        "[patch-next-runtime] the fetch-cache size probe was not found in any",
        `production runtime under ${dir}.`,
        "Next has most likely been upgraded and reshaped it. Check whether",
        "upstream now computes the size behind its guards (in which case delete",
        "this script AND patches/next@*.patch), and re-derive the pattern if not.",
      ].join(" "),
    );
  }

  console.log(
    `[patch-next-runtime] ${patched} runtime(s) patched, ${already} already deferred`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
