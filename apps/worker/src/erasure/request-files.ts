import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { strFromU8, unzipSync } from "fflate";

/**
 * Reads the attachments of Wargaming's "Data Deletion Request" mails.
 *
 * Each mail carries `deleted_accounts.zip`, holding one `accounts.csv`: an
 * `account_id` header and one SPA id per line (about 11,000 a month). The
 * sweep finds every one of those accounts on its own, so importing a mail is a
 * way to act on it at once, or to check that the sweep caught it, rather than
 * a step anything depends on.
 */

export type RequestFile = { source: string; ids: number[] };

/**
 * The ids of one `accounts.csv`.
 *
 * Strict on purpose: a line that is not an id means the format changed, and
 * erasing on a misread file is worse than refusing it.
 */
export function parseRequestCsv(text: string): number[] {
  const ids: number[] = [];
  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (line === "" || (index === 0 && line === "account_id")) continue;
    if (!/^\d+$/.test(line)) throw new Error(`line ${index + 1} is not an account id: ${line}`);
    const id = Number(line);
    if (!Number.isSafeInteger(id)) throw new Error(`line ${index + 1} is out of range: ${line}`);
    ids.push(id);
  }
  return ids;
}

/** The ids of every CSV inside one zip. */
export function parseRequestZip(bytes: Uint8Array): number[] {
  const entries = unzipSync(bytes);
  const csvs = Object.entries(entries).filter(([name]) => name.toLowerCase().endsWith(".csv"));
  if (csvs.length === 0) throw new Error("no CSV inside the archive");
  return csvs.flatMap(([, data]) => parseRequestCsv(strFromU8(data)));
}

/** Every request file under a path: a zip, a CSV, or a folder of them. */
export function readRequestFiles(path: string): RequestFile[] {
  if (statSync(path).isDirectory()) {
    return readdirSync(path)
      .sort()
      .flatMap((entry) => {
        const full = join(path, entry);
        const ext = extname(entry).toLowerCase();
        return statSync(full).isDirectory() || ext === ".zip" || ext === ".csv"
          ? readRequestFiles(full)
          : [];
      });
  }
  const bytes = readFileSync(path);
  const ext = extname(path).toLowerCase();
  if (ext === ".zip") return [{ source: basename(path), ids: parseRequestZip(bytes) }];
  if (ext === ".csv") return [{ source: basename(path), ids: parseRequestCsv(bytes.toString("utf8")) }];
  throw new Error(`not a .zip or .csv: ${path}`);
}
