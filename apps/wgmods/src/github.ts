// The release being published, read back from GitHub rather than trusted from
// the webhook: the request only names a tag, so a forged or replayed one can at
// worst ask for a release that already exists to be published again, which the
// hub check turns into a no-op.
import { createHmac, timingSafeEqual } from "node:crypto";
import { config } from "./config.js";
import type { Release, ReleaseNotes } from "./hub.js";
import { plainNotes } from "./notes.js";

const API = "https://api.github.com";
const ZIP = /^unicum\.gg_\d+\.\d+\.\d+(_wot_\d+(\.\d+){3})?\.zip$/;
/** One hub page's own download: the mod, the core and openwg, nothing else. */
const PAGE_ZIP = /^gg\.unicum\.([a-z]+)_\d+\.\d+\.\d+(_wot_\d+(\.\d+){3})?\.zip$/;

/** release.yml signs the body as `sha256=<hex hmac>`, like GitHub's own webhooks. */
export function verifySignature(body: Buffer, header: string | undefined): boolean {
  if (!header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", config.webhookSecret).update(body).digest();
  const given = Buffer.from(header.slice("sha256=".length), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function get(url: string): Promise<Response> {
  const response = await fetch(url, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "unicum.gg-wgmods" },
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response;
}

/** The folder a release zip unpacks the mod into, read from the zip's own index. */
function clientOf(zip: Buffer): string {
  // The central directory names every entry; the first `mods/<version>/` is it.
  const found = /mods\/(\d+(?:\.\d+){3})\//.exec(zip.toString("latin1"));
  if (!found) throw new Error("no mods/<version>/ inside the release zip");
  return found[1];
}

export async function readRelease(tag: string): Promise<Release> {
  const found = (await readReleases(tag)).releases.get("core");
  if (!found) throw new Error(`${tag} carries no unicum.gg_<version>_wot_<client>.zip`);
  return found;
}

/**
 * Every archive the release carries, by the mod key its page is keyed under.
 *
 * `release.yml` attaches the pack AND one zip per hub page, since 0.15.1: the
 * per-page zips were built on the live client's files and thrown away with the
 * runner, so the only download this service could ever find was the pack's and
 * every other page was filled in by hand from a developer's build. Which is
 * the one thing the release's client-files step exists to prevent, because
 * `statistics` ships `battleVehicleMarkersApp.swf` and that file REPLACES the
 * client's own.
 *
 * A release from before that change still yields `core` alone, and the pages
 * with no archive are skipped rather than failed: the service has to go on
 * publishing the pack across the version that introduces this.
 *
 * One archive refusing to download is NOT one of those, and it does not take
 * the release with it either: it comes back under `failed`, so the pages that
 * did download still go out and the tag stays pending for the one that did
 * not. Thrown, it would have skipped `publishPages` entirely, and with it both
 * the per-page catch and the pending write, so a 500 on one asset would have
 * dropped a whole release with a line on Discord and nothing to retry from.
 * The pack is the exception: its index names the client folder every other
 * archive unpacks into, so without it there is nothing to publish anywhere.
 */
export async function readReleases(tag: string): Promise<{ releases: Map<string, Release>; failed: Map<string, string> }> {
  if (!/^v\d+\.\d+\.\d+$/.test(tag)) throw new Error(`not a release tag: ${tag}`);
  const release = (await (await get(`${API}/repos/${config.repository}/releases/tags/${tag}`)).json()) as {
    draft: boolean;
    body: string | null;
    assets: { name: string; browser_download_url: string }[];
  };
  if (release.draft) throw new Error(`${tag} is a draft`);

  const wanted = new Map<string, { name: string; url: string }>();
  for (const asset of release.assets) {
    if (ZIP.test(asset.name)) {
      wanted.set("core", { name: asset.name, url: asset.browser_download_url });
      continue;
    }
    const page = PAGE_ZIP.exec(asset.name);
    if (page) wanted.set(page[1], { name: asset.name, url: asset.browser_download_url });
  }
  if (!wanted.has("core")) throw new Error(`${tag} carries no unicum.gg_<version>_wot_<client>.zip`);

  const notes = plainNotes(String(release.body ?? ""));
  const releases = new Map<string, Release>();
  const failed = new Map<string, string>();
  // The pack first, because its index names the client folder and every other
  // archive of the release unpacks into the same one.
  let client: string | undefined;
  for (const key of ["core", ...[...wanted.keys()].filter((entry) => entry !== "core")]) {
    const asset = wanted.get(key)!;
    try {
      const bytes = Buffer.from(await (await get(asset.url)).arrayBuffer());
      client ??= clientOf(bytes);
      releases.set(key, { version: tag.slice(1), client, notes, archive: { name: asset.name, bytes } });
    } catch (error) {
      if (key === "core") throw error;
      failed.set(key, `${asset.name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return { releases, failed };
}

/** Every published release's notes, which is what the hub's change log should list. */
export async function readAllNotes(): Promise<ReleaseNotes[]> {
  const releases = (await (await get(`${API}/repos/${config.repository}/releases?per_page=100`)).json()) as {
    draft: boolean;
    tag_name: string;
    body: string | null;
  }[];
  return releases
    .filter((release) => !release.draft && /^v\d+\.\d+\.\d+$/.test(release.tag_name))
    .map((release) => ({ version: release.tag_name.slice(1), body: plainNotes(String(release.body ?? "")) }))
    .filter((release) => release.body);
}
