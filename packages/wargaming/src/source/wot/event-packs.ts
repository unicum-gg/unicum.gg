import type { Transport } from "../../client/transport";
import { RateLimit } from "../../client/rate-limiter";
import { REPO, WOTSRC_CACHE_TTL_MS, type WotSrcBranch } from "./mirror";

/**
 * An event mode's pack: a folder under `res/<pack>/` beside the client's own,
 * shipping its own `item_defs` (`grinch`, `last_stand`, `story_mode`).
 */
export type EventPack = string;

/**
 * The packs read when the mirror cannot be listed: the ones known when the
 * listing replaced this list. A failed listing must not empty the event
 * vehicles, and since the catalogue only ever upserts, reading too few packs
 * costs nothing that was already written.
 */
export const KNOWN_EVENT_PACKS: readonly EventPack[] = [
  "grinch",
  "halloween",
  "last_stand",
  "story_mode",
];

const TEXT_DIR = "sources/res/text/lc_messages";

/**
 * Which packs declare vehicles, from the file names of a text folder listing.
 *
 * A pack names its vehicles in `<pack>.<nation>_vehicles.extend.po`, and every
 * pack declaring vehicles ships at least one: Story Mode names most of its own
 * in the nations' catalogues and still carries `story_mode.germany_vehicles`.
 * The nations themselves are not read from it, since a pack can declare a
 * vehicle of a nation whose names live elsewhere: the lists are probed for
 * every nation, a 404 being an answer.
 */
export function parseVehiclePacks(paths: readonly string[]): EventPack[] {
  const packs = new Set<EventPack>();
  for (const path of paths) {
    const found = /^([a-z0-9_]+)\.[a-z0-9_]+_vehicles\.extend\.po$/.exec(path);
    if (found) packs.add(found[1]);
  }
  return [...packs].sort();
}

// In-process, on top of the transport's cache: that one is optional, and the
// specs resource asks once per vehicle page, which unmemoized would spend the
// GitHub API's 60 unauthenticated calls an hour in minutes.
const memo = new Map<WotSrcBranch, { at: number; packs: Promise<EventPack[]> }>();
const FAILURE_TTL_MS = 10 * 60 * 1000;

/**
 * The event packs of a branch that declare vehicles, found by listing the
 * mirror rather than kept in a list, so the next event's vehicles are named on
 * the day it ships (Holiday Ops' `grinch` was missed: every vehicle of its
 * battles read "Unknown vehicle"). One GitHub API call per branch per cache
 * window. Falls back to `KNOWN_EVENT_PACKS` when the listing fails.
 */
export function fetchEventPacks(t: Transport, branch: WotSrcBranch): Promise<EventPack[]> {
  const held = memo.get(branch);
  if (held && Date.now() - held.at < WOTSRC_CACHE_TTL_MS) return held.packs;
  const packs = listVehiclePacks(t, branch).catch((err) => {
    console.error(`[wotsrc] could not list the event packs of ${branch}, reading the known ones:`, err);
    // Kept briefly, so a GitHub outage is not asked again on every call.
    memo.set(branch, { at: Date.now() - WOTSRC_CACHE_TTL_MS + FAILURE_TTL_MS, packs });
    return [...KNOWN_EVENT_PACKS];
  });
  memo.set(branch, { at: Date.now(), packs });
  return packs;
}

async function listVehiclePacks(t: Transport, branch: WotSrcBranch): Promise<EventPack[]> {
  const url = new URL(`https://api.github.com/repos/${REPO}/git/trees/${branch}:${TEXT_DIR}`);
  const body = await t.getText(url, {
    limit: RateLimit.None,
    cache: WOTSRC_CACHE_TTL_MS,
    headers: { accept: "application/vnd.github+json" },
  });
  const tree = JSON.parse(body) as { tree?: { path: string; type: string }[]; truncated?: boolean };
  if (!tree.tree || tree.truncated) throw new Error(`${url}: unusable listing`);
  const packs = parseVehiclePacks(
    tree.tree.filter((entry) => entry.type === "blob").map((entry) => entry.path),
  );
  // A listing naming none is not a client without events, it is a listing that
  // went wrong: every build has carried at least one since the packs existed.
  if (packs.length === 0) throw new Error(`${url}: no vehicle pack listed`);
  return packs;
}
