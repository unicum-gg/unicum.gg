// Alerts to a Discord webhook. A failed post is logged and swallowed: an alert
// that cannot be delivered must not take the publisher down with it.
import { config } from "./config.js";
import { readState, updateState } from "./state.js";

export async function notify(message: string): Promise<void> {
  console.log(`[wgmods] notify: ${message}`);
  if (!config.discordWebhook) return;
  try {
    const response = await fetch(config.discordWebhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: message, allowed_mentions: { parse: [] } }),
    });
    if (!response.ok) console.error(`[wgmods] discord answered ${response.status}`);
  } catch (error) {
    console.error("[wgmods] discord unreachable", error);
  }
}

export const loginLink = () => `${config.publicUrl}/login?token=${config.loginToken}`;

/**
 * Say something only when it is not what was last said under this key, which
 * is what keeps a standing condition off Discord every six hours. `undefined`
 * clears the key instead, so the next occurrence is announced again.
 *
 * It lives here rather than beside its callers because every one of them wants
 * the same thing: a page held behind a review, a page refusing its change log
 * and a dead session are all conditions that hold for days.
 */
export async function said(key: string, message: string | undefined): Promise<void> {
  const before = readState().saidOnce?.[key] ?? "";
  const now = message ?? "";
  if (now === before) return;
  updateState((state) => {
    const kept = { ...state.saidOnce };
    if (now) kept[key] = now;
    else delete kept[key];
    state.saidOnce = kept;
  });
  if (now) await notify(now);
}
