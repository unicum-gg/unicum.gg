// Alerts to a Discord webhook. A failed post is logged and swallowed: an alert
// that cannot be delivered must not take the publisher down with it.
import { config } from "./config.js";
import { readState, updateState } from "./state.js";

/**
 * What Discord takes in a webhook's `content`. A longer post is refused whole,
 * with a 400 this swallows, so it is cut here instead: six pages each failing
 * with a 400-character body from the hub is already past it, and the page
 * names at the start of each line are the half worth keeping.
 */
const LIMIT = 2000;

const fits = (message: string) =>
  message.length <= LIMIT ? message : `${message.slice(0, LIMIT - 24)}\n[...cut, see the log]`;

/** Whether Discord took it. The log keeps the whole message either way. */
export async function notify(message: string): Promise<boolean> {
  console.log(`[wgmods] notify: ${message}`);
  if (!config.discordWebhook) return true;
  try {
    const response = await fetch(config.discordWebhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: fits(message), allowed_mentions: { parse: [] } }),
    });
    if (!response.ok) console.error(`[wgmods] discord answered ${response.status}`);
    return response.ok;
  } catch (error) {
    console.error("[wgmods] discord unreachable", error);
    return false;
  }
}

export const loginLink = () => `${config.publicUrl}/login?token=${config.loginToken}`;

/**
 * The last turn taken on each key, in memory only: it guards two calls racing
 * inside one process and has nothing to say across a restart.
 */
const turns = new Map<string, number>();

/**
 * Say something only when it is not what was last said under this key, which
 * is what keeps a standing condition off Discord every six hours. `undefined`
 * clears the key instead, so the next occurrence is announced again.
 *
 * It lives here rather than beside its callers because every one of them wants
 * the same thing: a page held behind a review, a page refusing its change log
 * and a dead session are all conditions that hold for days.
 *
 * A message is written down only once Discord has taken it. Written first, a
 * webhook that was down for one pass would have turned "say this once" into
 * "never say this", for as long as the condition held.
 */
export async function said(key: string, message: string | undefined): Promise<void> {
  const turn = (turns.get(key) ?? 0) + 1;
  turns.set(key, turn);
  const before = readState().saidOnce?.[key] ?? "";
  const now = message ?? "";
  if (now === before) return;
  // Clearing is not a delivery and never waits on one.
  if (!now) {
    updateState((state) => {
      const kept = { ...state.saidOnce };
      delete kept[key];
      state.saidOnce = kept;
    });
    return;
  }
  if (!(await notify(now))) return;
  // Something else spoke for this key while Discord was answering, and a
  // publish and a keep-alive pass do overlap: both call `updateChangeLog`, and
  // the publish is started without being awaited. Writing anyway would leave a
  // resolved condition's message in place and silence its next occurrence.
  if (turns.get(key) !== turn) return;
  updateState((state) => {
    state.saidOnce = { ...state.saidOnce, [key]: now };
  });
}
