// What has to survive a restart: the release waiting for a session, and which
// alerts were already sent. On the same volume as the browser profile, since a
// redeploy that kept one and lost the other would either publish twice or
// announce the same dead session on every boot.
import fs from "node:fs";
import path from "node:path";
import { config } from "./config.js";

export type State = {
  /** A release tag that could not be published yet, retried once logged in. */
  pending?: string;
  /** The last tag that reached the hub, so a repeated webhook is a no-op. */
  published?: string;
  /** Alerts are sent on the edge, never repeated while the condition holds. */
  alerted: { loggedOut?: boolean; expiring?: boolean };
  /**
   * The versions the hub was last seen dropping from the change log, as one
   * string, so the same loss is reported once rather than every pass. Its own
   * field rather than an `alerted` flag: that one is cleared wholesale when a
   * session comes back, which has nothing to do with this.
   */
  notesLost?: string;
  /**
   * What the last save added to each page's change log and when, judged on a
   * later pass: the hub drops a save hours after accepting it, not minutes.
   * Keyed by mod key, since 0.15.1 publishes every page and not the pack
   * alone; a file written before that holds one unkeyed entry, which
   * `readState` moves under `core`.
   */
  notesAdded?: Record<string, { versions: string[]; at: number }>;
  /**
   * The last thing said on Discord under each key, so a standing condition is
   * announced once rather than on every pass. `changelog.ts` holds the keys.
   */
  saidOnce?: Record<string, string>;
  /**
   * The tag last announced as held behind a version in review. Releases are
   * no longer held (a version in review is hidden instead), so this is only
   * cleared, for a state file written before that.
   */
  held?: string;
  /**
   * The WG ID security token's expiry as last seen. It did not move on a silent
   * re-login when measured (2026-11-06), which is what caps a session at about
   * fourteen days; if it ever does move without a login, that is worth knowing.
   */
  tokenExpiry?: number;
};

const file = () => path.join(config.dataDir, "state.json");

export function readState(): State {
  let stored: Record<string, unknown>;
  try {
    stored = JSON.parse(fs.readFileSync(file(), "utf8"));
  } catch {
    return { alerted: {} };
  }
  // `notesAdded` was one entry for the pack before every page was published.
  const added = stored.notesAdded as State["notesAdded"] | { versions: string[]; at: number } | undefined;
  if (added && Array.isArray((added as { versions?: unknown }).versions)) {
    stored.notesAdded = { core: added as { versions: string[]; at: number } };
  }
  const state = stored as State;
  return { ...state, alerted: state.alerted ?? {} };
}

export function writeState(state: State): void {
  const target = file();
  fs.writeFileSync(`${target}.tmp`, JSON.stringify(state, null, 2));
  fs.renameSync(`${target}.tmp`, target);
}

export function updateState(change: (state: State) => void): State {
  const state = readState();
  change(state);
  writeState(state);
  return state;
}
