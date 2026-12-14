// Adding a version to the mod on wgmods.net, through the same two views its own
// edit page uses. A port of unicum.gg-mod's tools/publish_hub.py, which found
// every one of these the hard way: read its comments before changing a call.
import fs from "node:fs";
import path from "node:path";
import type { BrowserContext } from "playwright-core";
import { config } from "./config.js";
import { HUB, hubHeaders } from "./browser.js";

const OWNER = (mod: number) => `${HUB}/api/mods/${mod}/owner/`;
const EDIT = (mod: number) => `${HUB}/${mod}/edit/`;
const UPLOAD = `${HUB}/api/mods/mod_file_upload`;
// Not a nested route and not a write on the mod: a PATCH carrying `versions`
// answers 200 and adds nothing.
const VERSIONS = `${HUB}/api/mods/versions/`;
const COMMENTS = (mod: number) => `${HUB}/api/mods/comments/?mod_id=${mod}`;
// How the hub numbers a version's review (MOD_VERSION_STATUS in its own bundle:
// PENDING_REVIEW, PUBLISHED, REJECTED).
const VERSION_STATUS = ["in review", "published", "rejected"];
/**
 * How many versions the hub keeps for one mod, and the reason the rest of this
 * file is careful: adding the seventh PURGES the oldest.
 *
 * Measured on 2026-12-01 over the hub's whole version table, which its own
 * `/api/mods/versions/` serves unfiltered to anybody: 17098 versions across
 * 6345 mods, and not one mod holds more than six. 1319 sit at exactly six.
 */
const SLOTS = 6;
// The edit page carries the client versions it offers inside a JS string
// literal, where every quote is the six characters ".
const GAME_VERSIONS = /(?:\\u0022|")gameVersions(?:\\u0022|")\s*:\s*(\[.*?\])/s;

export type Release = {
  version: string;
  /** The mods folder the archive unpacks into, which picks the hub's client. */
  client: string;
  notes: string;
  archive: { name: string; bytes: Buffer };
};

export type ReleaseNotes = { version: string; body: string };

async function json(context: BrowserContext, url: string): Promise<any> {
  const response = await context.request.get(url, {
    headers: await hubHeaders(context),
    failOnStatusCode: false,
  });
  if (response.status() !== 200) throw new Error(`${url}: HTTP ${response.status()}`);
  return response.json();
}

/** The hub's own id for a client version, read off the edit page. */
async function gameVersionId(context: BrowserContext, mod: number, client: string): Promise<number> {
  const response = await context.request.get(EDIT(mod), { failOnStatusCode: false });
  if (response.status() !== 200) throw new Error(`${EDIT(mod)}: HTTP ${response.status()}`);
  const found = GAME_VERSIONS.exec(await response.text());
  if (!found) throw new Error(`no gameVersions on ${EDIT(mod)}`);
  const versions: { id: number; version: string }[] = JSON.parse(found[1].replaceAll("\\u0022", '"'));
  const match = versions.find((entry) => entry.version === client);
  if (!match) {
    const offered = versions.slice(0, 6).map((entry) => entry.version).join(", ");
    throw new Error(`the hub does not offer client ${client} yet; it offers ${offered}`);
  }
  return Number(match.id);
}


/** A version as the hub holds it, in the one slot it occupies. */
export type Slot = {
  id: number;
  version: string;
  /** The hub's own number: 0 waiting, 1 approved, 2 refused. */
  status: number;
  review: string;
  client?: string;
  created: string;
  notes: number;
};

/** Everything the owner's view says about where the mod stands. */
export type ReviewState = {
  /** MOD_STATE: 0 draft, 1 in review, 2 refused, 3 published, 4 published with
   *  an update in review, 5 published with a refused update. */
  state: number;
  /** MOD_STATUS_TYPES, a different enum: 0 draft, 1 in review, 2 published, 3 refused. */
  status: number;
  hidden: boolean;
  slots: Slot[];
  waiting: Slot[];
  approved: Slot[];
  changeLog: string[];
  comments: unknown;
};

/**
 * Where every version stands with the reviewers, and what they said. Only the
 * owner's view holds it: the public one lists what has already been accepted,
 * so a version waiting or refused looks exactly like one never sent.
 *
 * Returned as data rather than as log lines because nothing kept it: the state
 * of the mod's page was readable for six hours in a container log and nowhere
 * else, which is how the page could go dark unnoticed. `/review` serves this,
 * and `reviewLines` is the same thing said out loud.
 */
export async function reviewState(context: BrowserContext, page: number): Promise<ReviewState> {
  const mod = await json(context, OWNER(page));
  const comments = await json(context, COMMENTS(page)).catch(() => null);
  const slots: Slot[] = (mod.versions ?? []).map((entry: any) => ({
    id: Number(entry.id),
    version: String(entry.version),
    status: Number(entry.status),
    review: VERSION_STATUS[entry.status] ?? `status ${entry.status}`,
    client: entry.game_version?.version,
    created: entry.created_at,
    notes: String(entry.change_log ?? "").length,
  }));
  return {
    state: Number(mod.state),
    status: Number(mod.status),
    hidden: Boolean(mod.is_hidden),
    slots,
    waiting: slots.filter((slot) => slot.status === 0),
    approved: slots.filter((slot) => slot.status === 1),
    changeLog: (mod.change_log ?? []).map((entry: { version?: unknown }) => String(entry.version)),
    comments,
  };
}

/** The same state, as the lines every keep-alive pass logs. */
export function reviewLines(review: ReviewState): string[] {
  const lines = [
    `mod state ${review.state}, status ${review.status}, hidden ${review.hidden}, ` +
      `${review.slots.length}/${SLOTS} slots, ${review.approved.length} approved, ${review.waiting.length} waiting`,
  ];
  for (const slot of review.slots) {
    lines.push(`${slot.version}: ${slot.review}, client ${slot.client}, created ${slot.created}, notes ${slot.notes} chars`);
  }
  lines.push(`change log list: ${review.changeLog.join(", ")}`);
  lines.push(`comments: ${JSON.stringify(review.comments).slice(0, 6000)}`);
  return lines;
}

const newestFirst = (a: { version: string }, b: { version: string }) =>
  b.version.localeCompare(a.version, undefined, { numeric: true });

/** Everything on the mod a save must leave as it found it. */
function untouched(mod: any): string {
  return JSON.stringify({
    author: mod.author_name,
    status: mod.status,
    tags: mod.tags,
    screenshots: (mod.screenshots ?? []).map((entry: { source: string }) => entry.source),
    localizations: mod.localizations,
    versions: (mod.versions ?? []).map((entry: { id: number; status: number }) => [entry.id, entry.status]),
  });
}

/**
 * The releases the mod's change log does not list, by version.
 *
 * Read-only, and the whole point of asking it twice: the hub takes a change
 * log, answers the save with the new list, and has been measured DROPPING it
 * again a minute or two later while a version of the mod is in review (0.10.0
 * on 2026-11-18, three saves, two of them undone with nothing said). So "it
 * saved" is not "it kept it", and only asking again later tells the two apart.
 */
export async function missingNotes(
  context: BrowserContext,
  page: number,
  releases: ReleaseNotes[],
): Promise<string[]> {
  const mod = await json(context, OWNER(page));
  const listed = new Set((mod.change_log ?? []).map((entry: { version: string }) => entry.version));
  return releases.filter((release) => !listed.has(release.version)).map((release) => release.version);
}

/**
 * Add the releases missing from the mod's own change log, which is what its
 * page lists. A version's `change_log` does not reach that list: only saving
 * the whole mod does, so this sends what the edit page's Save sends, built from
 * the mod as it stands. Returns the versions added and whether anything else
 * on the mod moved, which is checked rather than assumed.
 */
export async function syncChangeLog(
  context: BrowserContext,
  page: number,
  releases: ReleaseNotes[],
): Promise<{ added: string[]; moved: boolean; skipped?: string }> {
  const before = await json(context, OWNER(page));
  // A draft or a refused mod saves its version along with it, which this does
  // not. Reported rather than thrown: several of our own pages are drafts
  // being written, and a normal state must not read as a failure every pass.
  if ([0, 2].includes(before.state)) {
    return { added: [], moved: false, skipped: `mod state ${before.state}, saved only from the form` };
  }
  const listed = new Set((before.change_log ?? []).map((entry: { version: string }) => entry.version));
  const missing = releases.filter((release) => !listed.has(release.version));
  if (!missing.length) return { added: [], moved: false };

  fs.writeFileSync(path.join(config.dataDir, `mod-${page}-before-${Date.now()}.json`), JSON.stringify(before));
  const saved = await context.request.put(`${HUB}/api/mods/${page}/`, {
    headers: { ...(await hubHeaders(context)), "Content-Type": "application/json", "X-API-Version": "2" },
    data: {
      status: before.status,
      tags: before.tags,
      author_name: before.author_name || null,
      change_log: [...(before.change_log ?? []), ...missing.map((release) => ({ ...release, date: "" }))].sort(newestFirst),
      screenshots: (before.screenshots ?? []).map((entry: { id: number; source: string }, position: number) => ({
        screenshot: entry.id,
        source: entry.source,
        position,
      })),
      localizations: (before.localizations ?? []).map((entry: any) => ({
        lang: entry.lang.id,
        title: entry.title,
        description: entry.description,
        installation_guide: entry.installation_guide,
      })),
      versions: [],
    },
    failOnStatusCode: false,
  });
  if (saved.status() !== 200) throw new Error(`saving the mod: HTTP ${saved.status()} ${(await saved.text()).slice(0, 600)}`);

  const after = await json(context, OWNER(page));
  const now = new Set((after.change_log ?? []).map((entry: { version: string }) => entry.version));
  const lost = missing.filter((release) => !now.has(release.version)).map((release) => release.version);
  if (lost.length) throw new Error(`saved, but the change log still lacks ${lost.join(", ")}`);
  return {
    added: missing.map((release) => release.version),
    moved: untouched(before) !== untouched(after) || before.state !== after.state,
  };
}

/**
 * Whether a release may take the place of a version waiting for a reviewer.
 *
 * The edit page offers no way to add a version while one is in review; the API
 * takes one. It does not queue the new one behind it: the version that was
 * under review STAYS at "in review" for good, never reaching a reviewer and
 * never approved, and it keeps the slot it occupies. With only `SLOTS` of
 * them, each release sent that way purges the OLDEST version the hub holds.
 *
 * So the answer turns on one thing, and it is not the mod's state: whether the
 * mod still has an APPROVED version. That is the one the page serves and the
 * one players download.
 *
 *   It has one  -> wait. Holding costs nothing anybody can see: the page keeps
 *                  serving the approved version. Replacing spends a slot to
 *                  buy a queue position, and six of those purge the last
 *                  approved version, after which the page answers 404 to
 *                  everyone and its owner cannot undo it (the hub refuses to
 *                  delete the version it calls the last published one, 403
 *                  "Last published version cannot be deleted.", 2026-11-21,
 *                  and nothing in its frontend asks for a review again,
 *                  because adding a version IS the request).
 *   It has none -> send. The page is already dark, there is nothing left to
 *                  protect, and a release held for a review that never comes
 *                  is never reviewed at all.
 *
 * Mod 7928 measured both halves of that the hard way. On 2026-12-01: sixteen
 * releases out, six slots, every one waiting, the oldest from 2026-10-15, the
 * ten others gone from the hub's table, nothing approved since the run began
 * on 2026-10-14 with three releases in under two hours against a median review
 * of about a day, and a page nobody can see. Of the seven mods hub-wide
 * carrying an update in review that day, the five whose page still answered
 * 200 each held at least one approved version and exactly one waiting.
 */
export function mayReplace(review: ReviewState): boolean {
  return review.approved.length === 0;
}

/**
 * The edit page's "Cancel review": delete the version under review. False when
 * the hub refuses, which it does while no version of the mod has ever been
 * approved (403 "Last published version cannot be deleted.", 2026-11-21).
 */
export async function cancelReview(context: BrowserContext, id: number): Promise<boolean> {
  const response = await context.request.delete(`${VERSIONS}${id}/`, {
    headers: await hubHeaders(context),
    failOnStatusCode: false,
  });
  if ([200, 202, 204].includes(response.status())) return true;
  if (response.status() === 403) return false;
  throw new Error(`${VERSIONS}${id}/: HTTP ${response.status()} ${(await response.text()).slice(0, 400)}`);
}

/**
 * Takes a version off the mod's page without deleting it: what is left when
 * the hub refuses `cancelReview`. Reversible with `is_visible: true`.
 */
export async function hideVersion(context: BrowserContext, id: number): Promise<void> {
  const response = await context.request.patch(`${VERSIONS}${id}/`, {
    headers: { ...(await hubHeaders(context)), "Content-Type": "application/json" },
    data: { is_visible: false },
    failOnStatusCode: false,
  });
  if (![200, 202].includes(response.status())) {
    throw new Error(`${VERSIONS}${id}/: HTTP ${response.status()} ${(await response.text()).slice(0, 400)}`);
  }
}

/**
 * Write a version's own notes, which is what a moderator reads.
 *
 * Its own call because creating the version and attaching its notes are two
 * requests and the second fails on its own: a later pass that finds the
 * version already there has to be able to finish the job rather than call the
 * page done. The mod's change log is a different field and repairs nothing
 * here.
 */
export async function setNotes(context: BrowserContext, id: number, notes: string): Promise<void> {
  const instance = `${VERSIONS}${id}/`;
  const patched = await context.request.patch(instance, {
    headers: { ...(await hubHeaders(context)), "Content-Type": "application/json" },
    data: { change_log: notes },
    failOnStatusCode: false,
  });
  if (![200, 202].includes(patched.status())) throw new Error(`${instance}: HTTP ${patched.status()}`);
}

/** Upload the archive and create the version. Wargaming reviews it before it shows. */
export async function addVersion(context: BrowserContext, page: number, release: Release): Promise<number> {
  const clientId = await gameVersionId(context, page, release.client);
  const headers = await hubHeaders(context);

  const uploaded = await context.request.post(UPLOAD, {
    headers,
    multipart: {
      source: { name: release.archive.name, mimeType: "application/zip", buffer: release.archive.bytes },
    },
    failOnStatusCode: false,
    timeout: 300_000,
  });
  if (![200, 201].includes(uploaded.status())) {
    throw new Error(`${UPLOAD}: HTTP ${uploaded.status()} ${(await uploaded.text()).slice(0, 400)}`);
  }
  const file = await uploaded.json();

  const created = await context.request.post(VERSIONS, {
    headers: { ...headers, "Content-Type": "application/json" },
    data: {
      mod: page,
      game_version: clientId,
      version: release.version,
      is_visible: true,
      change_log: release.notes,
      temporary_version_file: file.id,
      temporary_version_file_access_token: file.access_token,
    },
    failOnStatusCode: false,
  });
  if (![200, 201].includes(created.status())) {
    throw new Error(`${VERSIONS}: HTTP ${created.status()} ${(await created.text()).slice(0, 600)}`);
  }
  const version = await created.json();

  // The hub's own form posts the notes nowhere, so they are checked rather
  // than trusted, and attached to the instance if they did not stick.
  if (release.notes && !String(version.change_log ?? "").trim()) {
    await setNotes(context, Number(version.id), release.notes);
  }
  return Number(version.id);
}
