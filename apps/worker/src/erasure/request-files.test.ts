import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { strToU8, zipSync } from "fflate";
import { parseRequestCsv, parseRequestZip, readRequestFiles } from "./request-files";

// The shape of the attachment as Wargaming sends it: a header, one id a line.
const CSV = "account_id\n1079636855\n741623793\n575887688\n";

describe("parseRequestCsv", () => {
  test("reads one id a line under the header", () => {
    assert.deepEqual(parseRequestCsv(CSV), [1079636855, 741623793, 575887688]);
  });

  test("accepts Windows line ends and a trailing blank", () => {
    assert.deepEqual(parseRequestCsv("account_id\r\n12\r\n\r\n"), [12]);
  });

  test("refuses a line that is not an id, rather than guessing at a new format", () => {
    assert.throws(() => parseRequestCsv("account_id\n12,eu\n"), /line 2/);
  });
});

describe("parseRequestZip", () => {
  test("reads the CSV inside the archive", () => {
    const zip = zipSync({ "accounts.csv": strToU8(CSV) });
    assert.deepEqual(parseRequestZip(zip), [1079636855, 741623793, 575887688]);
  });

  test("refuses an archive with no CSV", () => {
    assert.throws(() => parseRequestZip(zipSync({ "readme.txt": strToU8("hi") })), /no CSV/);
  });
});

describe("readRequestFiles", () => {
  test("reads every zip and CSV of a folder, each under its own name", () => {
    const dir = mkdtempSync(join(tmpdir(), "erasure-"));
    writeFileSync(join(dir, "deleted_accounts.zip"), zipSync({ "accounts.csv": strToU8(CSV) }));
    writeFileSync(join(dir, "extra.csv"), "account_id\n42\n");
    writeFileSync(join(dir, "notes.txt"), "ignored");
    assert.deepEqual(readRequestFiles(dir), [
      { source: "deleted_accounts.zip", ids: [1079636855, 741623793, 575887688] },
      { source: "extra.csv", ids: [42] },
    ]);
  });
});
