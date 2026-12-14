// One release, every hub page it belongs on.
//
// The pack's page was the only one this service could reach for as long as the
// release carried the pack's zip alone: `build_release.py` had been writing one
// archive per page since the pages existed, on the live client's files, and
// `gh release create` threw them away with the runner. So every page but the
// pack was filled in by hand from whatever a developer's machine had built,
// which is what the release's client-files step exists to prevent.
//
// The rules a page is published under are the pack's, applied per page rather
// than once: `mayReplace` and the six slots behind it are a property of a mod
// on the hub, not of this service, and each page has its own count.
import type { BrowserContext } from "playwright-core";
import { config } from "./config.js";
import { addVersion, cancelReview, hideVersion, mayReplace, reviewState, setNotes } from "./hub.js";
import type { Release } from "./hub.js";

/** MOD_STATUS_TYPES: a page this does not touch is one not in 2, published. */
const PUBLISHED = 2;

export type PageOutcome = {
  /** The mod key, as the release names its archive and `config.pages` keys it. */
  key: string;
  page: number;
  state:
    | "sent"
    | "already"
    /** The release carries no archive for this page. */
    | "no-archive"
    /** A draft or a refused page: adding a version there publishes nothing. */
    | "not-published"
    /** A version is waiting and the page still serves an approved one. */
    | "held"
    | "failed";
  id?: number;
  /** The version in review, for `held`; the error, for `failed`; what was
   *  repaired, for `already`. */
  detail?: string;
};

/**
 * Every page, in a stable order with the pack first.
 *
 * Pages with no archive in the release are NOT dropped here: a release from
 * before the per-page zips existed must say so once per page rather than look
 * like a release that reached everything.
 */
export function pagesOf(): { key: string; page: number }[] {
  const keys = Object.keys(config.pages).sort((a, b) => (a === "core" ? -1 : b === "core" ? 1 : a.localeCompare(b)));
  return keys.map((key) => ({ key, page: config.pages[key]! }));
}

async function publishOne(
  context: BrowserContext,
  key: string,
  page: number,
  release: Release | undefined,
): Promise<PageOutcome> {
  if (!release) return { key, page, state: "no-archive" };

  const review = await reviewState(context, page);
  // Read once: this used to ask `hasVersion` and then the review state, which
  // is the same owner view twice and left no way to see the version's notes.
  const already = review.slots.find((slot) => slot.version === release.version);
  if (already) {
    // Creating the version and attaching its notes are two calls, and the
    // second can fail on its own. The retry that follows would otherwise see
    // the version, call the page done, and leave a moderator reading nothing:
    // the mod's change log is a different field and cannot repair this one.
    // Published pages only: a draft is left alone ENTIRELY, and a version it
    // holds with empty notes is a version no reviewer will ever open.
    if (review.status === PUBLISHED && release.notes && !already.notes) {
      await setNotes(context, already.id, release.notes);
      return { key, page, state: "already", id: already.id, detail: "notes repaired" };
    }
    return { key, page, state: "already", id: already.id };
  }

  // A draft is a page being written, and a refused one is a page waiting on its
  // owner. Adding a version to either reaches no player and spends a slot.
  if (review.status !== PUBLISHED) return { key, page, state: "not-published", detail: `status ${review.status}` };

  const inReview = review.waiting[0];
  if (inReview && !mayReplace(review)) {
    return { key, page, state: "held", detail: review.waiting.map((slot) => slot.version).join(", ") };
  }
  if (inReview) {
    if (!(await cancelReview(context, inReview.id))) await hideVersion(context, inReview.id);
  }
  return { key, page, state: "sent", id: await addVersion(context, page, release) };
}

/**
 * Publish what the release holds, page by page, and report each one.
 *
 * A page that throws does not take the others with it: the pack reaching the
 * hub while one per-mod page fails on its own is worth more than an all or
 * nothing pass, and the failure is in the result rather than in the log.
 */
export async function publishPages(
  context: BrowserContext,
  releases: Map<string, Release>,
  unreadable: Map<string, string> = new Map(),
): Promise<PageOutcome[]> {
  const out: PageOutcome[] = [];
  for (const { key, page } of pagesOf()) {
    // An archive GitHub would not serve is a failure and not an absent one:
    // `no-archive` finishes the page, this keeps the tag pending for it.
    const unread = unreadable.get(key);
    if (unread) {
      out.push({ key, page, state: "failed", detail: `the archive could not be downloaded, ${unread}` });
      continue;
    }
    try {
      out.push(await publishOne(context, key, page, releases.get(key)));
    } catch (error) {
      out.push({ key, page, state: "failed", detail: error instanceof Error ? error.message : String(error) });
    }
  }
  return out;
}

/** The one line each outcome is worth, for the log and for Discord. */
export function outcomeLine(outcome: PageOutcome): string {
  const where = `${outcome.key} (${outcome.page})`;
  switch (outcome.state) {
    case "sent":
      return `${where}: version ${outcome.id} created`;
    case "already":
      return `${where}: already on the hub${outcome.detail ? `, ${outcome.detail}` : ""}`;
    case "no-archive":
      return `${where}: the release carries no archive for it`;
    case "not-published":
      return `${where}: not a published page (${outcome.detail}), left alone`;
    case "held":
      return `${where}: held, ${outcome.detail} still waiting for a reviewer`;
    case "failed":
      return `${where}: FAILED, ${outcome.detail}`;
  }
}
