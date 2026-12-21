import { unstable_cache } from "next/cache";
import { MOD_RELEASE_CACHE_SECONDS } from "@unicum.gg/shared";
import APP from "@/constants/app";
import { isModKey, MODS, ModKey, PACK_HUB_ID, type ModEntry } from "./catalog";

/**
 * Which version of the mod each place is handing out.
 *
 * The two are rarely the same, and that gap is the whole reason the mod page
 * offers two ways to get it: a release lands on GitHub the moment it is cut,
 * and reaches wgmods only once Wargaming has reviewed it, which took six days
 * for 0.1.1. Naming both versions is what makes that legible to a player, who
 * otherwise sees two download paths and no way to tell them apart.
 *
 * Neither call is allowed to break the page. A version is a nice thing to
 * print, never the reason someone came, so every failure resolves to null and
 * the page simply says less.
 */
export type ModVersions = {
  /** The newest release, e.g. "0.2.0", or null when GitHub could not be read. */
  latest: string | null;
  /** The newest release's zip, as that release names it, or null when unknown. */
  archive: string | null;
  /** Each mod's own zip in that release (`gg.unicum.<key>_...`), where it ships one. */
  archives: Partial<Record<ModKey, string>>;
  /** What the hub currently serves for the pack, or null when its API could not be read. */
  hub: string | null;
  /** Where each mod's own hub page stands: see `ModHubState`. */
  mods: Record<ModKey, ModHubState>;
};

/**
 * One mod's hub page. `listed` is what puts it on `/mods` and gives it a page
 * (see `catalog.ts`): false only when the hub ANSWERED that nothing there is
 * approved. A hub that could not be read keeps the mod listed with no version,
 * because reading a blip as "not approved" would 404 an indexed page for the
 * hour the answer is cached.
 */
export type ModHubState = { listed: boolean; version: string | null };

const GITHUB_RELEASE_BY_TAG = "https://api.github.com/repos/unicum-gg/unicum.gg-mod/releases/tags/";
/** Answers a 302 onto `/releases/tag/<tag>`: the newest tag, outside the API's quota. */
const LATEST_RELEASE_PAGE = `${APP.EXTERNAL.MOD_SOURCE}/releases/latest`;
const ARCHIVE = /^unicum\.gg_.+\.zip$/;
/** A single mod's archive, named after its key: `gg.unicum.minimap_0.15.1_wot_2.4.2.1.zip`. */
const MOD_ARCHIVE = /^gg\.unicum\.([a-z]+)_.+\.zip$/;

/**
 * The hub's own endpoint, the one its mod page calls to draw itself.
 *
 * Undocumented and not offered for third-party use, so it is treated as it
 * deserves: read defensively, cached hard, and never load-bearing. It needs
 * `X-Requested-With`, without which it answers 404 rather than saying what it
 * wants, which is how it was first mistaken for not existing at all.
 */
const wgmodsApi = (id: number) => `https://wgmods.net/api/mods/${id}/`;

type Release = Pick<ModVersions, "latest" | "archive" | "archives">;

/**
 * The newest release's tag, read off the redirect github.com answers for
 * `/releases/latest` rather than off the API.
 *
 * Unauthenticated, the API allows 60 calls an hour per IP, and this server
 * shares them with the vehicle mirrors and the Onslaught seasons: reading the
 * release from it every five minutes spent that quota, and a refused call
 * left the page with no version and no archive (2026-12-21). The redirect
 * costs nothing against it, so the tag can be read as often as the
 * announcement needs, and the API is asked only once per tag, below.
 *
 * Throws rather than answering null, so `unstable_cache` keeps no failure: a
 * blip must cost the next render a retry, not five minutes of a page with no
 * version on it.
 */
async function readLatestTag(): Promise<string> {
  const response = await fetch(LATEST_RELEASE_PAGE, {
    redirect: "manual",
    signal: AbortSignal.timeout(5000),
  });
  const tag = /\/releases\/tag\/([^/?#]+)$/.exec(response.headers.get("location") ?? "")?.[1];
  if (!tag) throw new Error(`GitHub answered ${response.status} without a release tag`);
  return decodeURIComponent(tag);
}

/**
 * One release's archives, from the API. Keyed by the tag (`unstable_cache`
 * puts the arguments in the key) and held for a day, since a published
 * release's assets do not move: this is one API call per release, not per
 * page view. Throws on failure for the reason `readLatestTag` does.
 */
async function readRelease(tag: string): Promise<Release> {
  const response = await fetch(`${GITHUB_RELEASE_BY_TAG}${encodeURIComponent(tag)}`, {
    headers: { Accept: "application/vnd.github+json" },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${tag}`);
  const body = (await response.json()) as {
    assets?: { name?: unknown; browser_download_url?: unknown }[];
  };
  const zip = body.assets?.find((asset) => typeof asset.name === "string" && ARCHIVE.test(asset.name));
  const archives: Partial<Record<ModKey, string>> = {};
  for (const asset of body.assets ?? []) {
    const key = typeof asset.name === "string" ? MOD_ARCHIVE.exec(asset.name)?.[1] : undefined;
    if (key && isModKey(key) && typeof asset.browser_download_url === "string") {
      archives[key] = asset.browser_download_url;
    }
  }
  return {
    archives,
    // Releases are tagged `v0.2.0`; the page prints the version, not the tag.
    latest: tag.replace(/^v/, ""),
    archive: typeof zip?.browser_download_url === "string" ? zip.browser_download_url : null,
  };
}

/**
 * The newest approved version on a hub page: a string, null when the hub says
 * there is none (its API answers 404 for a page with nothing approved), and
 * undefined when the hub could not be read at all.
 */
async function readHubPage(id: number): Promise<string | null | undefined> {
  try {
    const response = await fetch(wgmodsApi(id), {
      headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest" },
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 404) return null;
    if (!response.ok) return undefined;
    const body = (await response.json()) as { versions?: unknown };
    // Only published versions are listed here; one in review is not, which is
    // exactly the state this is meant to show.
    const versions = Array.isArray(body.versions) ? body.versions : [];
    const newest = versions[0] as { version?: unknown } | undefined;
    return typeof newest?.version === "string" ? newest.version : null;
  } catch {
    return undefined;
  }
}

function hubState(version: string | null | undefined): ModHubState {
  return { listed: version !== null, version: version ?? null };
}

async function readHubs(): Promise<Pick<ModVersions, "hub" | "mods">> {
  const [hub, ...mods] = await Promise.all([
    readHubPage(PACK_HUB_ID),
    ...MODS.map((mod) => readHubPage(mod.hub)),
  ]);
  return {
    hub: hub ?? null,
    mods: Object.fromEntries(MODS.map((mod, index) => [mod.key, hubState(mods[index])])) as Record<
      ModKey,
      ModHubState
    >,
  };
}

/**
 * The newest tag, held for `MOD_RELEASE_CACHE_SECONDS` rather than the hub's
 * hour, because the Discord announcement sends players here for it (see that
 * constant). Free against the API quota, see `readLatestTag`.
 */
const getLatestTag = unstable_cache(readLatestTag, ["mod-versions", "latest-tag"], {
  revalidate: MOD_RELEASE_CACHE_SECONDS,
  tags: ["mod-versions"],
});

const getRelease = unstable_cache(readRelease, ["mod-versions", "release-by-tag"], {
  revalidate: 86_400,
  tags: ["mod-versions"],
});

/**
 * The newest release, never failing. With the tag but not its archives, the
 * version is still printed and the button opens that release's page; with
 * neither, the page says less, as it always has.
 */
async function getLatestRelease(): Promise<Release> {
  const tag = await getLatestTag().catch(() => null);
  if (!tag) return { latest: null, archive: null, archives: {} };
  return getRelease(tag).catch(() => ({
    latest: tag.replace(/^v/, ""),
    archive: `${APP.EXTERNAL.MOD_SOURCE}/releases/tag/${tag}`,
    archives: {},
  }));
}

/**
 * The hub pages, cached for an hour: a version reaches the hub only once
 * Wargaming has reviewed it, which is days rather than minutes, and the
 * endpoint is somebody else's. A page view must not turn into a call to it.
 */
const getHubVersions = unstable_cache(readHubs, ["mod-versions", "hub-pages"], {
  revalidate: 3600,
  tags: ["mod-versions"],
});

export async function getModVersions(): Promise<ModVersions> {
  const [release, hubs] = await Promise.all([getLatestRelease(), getHubVersions()]);
  return { ...release, ...hubs };
}

/**
 * Where a download button points, given the zip the release listed.
 *
 * Straight at the versioned asset, so what lands in the player's downloads is
 * `unicum.gg_0.9.0_wot_2.4.1.1.zip` and says which build it is and for which
 * client. The alternative was a second copy published under a fixed name, which
 * `releases/latest/download` could resolve without reading anything; it would
 * have handed everyone a `unicum.gg.zip` that names nothing, and cost a
 * duplicate of the archive on every release. The URL is read rather than built
 * because the client in the name is only known to the build.
 *
 * Without one there is nothing to point at, so the link falls back to the
 * releases page: one click more, and still the right build.
 */
export function modArchiveUrl(archive: string | null): string {
  return archive ?? `${APP.EXTERNAL.MOD_SOURCE}/releases/latest`;
}

/**
 * Whether a reader is offered a mod: its hub page is listed, or it is one the
 * catalogue lets out before the hub (`beforeHub`) and the release carries its
 * archive, which is then the only download the page offers.
 */
export function isOffered(mod: ModEntry, versions: ModVersions): boolean {
  if (versions.mods?.[mod.key]?.listed) return true;
  return Boolean(mod.beforeHub && versions.archives?.[mod.key]);
}

/** The mods a reader is offered. */
export function publishedMods(versions: ModVersions) {
  return MODS.filter((mod) => isOffered(mod, versions));
}
