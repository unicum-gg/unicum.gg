// Everything the publisher reads from its environment, read once.
//
// Defaults live here and nowhere else, for the reason apps/sentinel's compose
// file spells out: a fallback written in compose as well as in the code is two
// values that must agree, and Coolify persists the compose one.

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

const optional = (name: string) => process.env[name]?.trim() || undefined;

/**
 * Every hub page a release can reach, keyed by the name the mod repo gives the
 * archive built for it: `gg.unicum.<key>_<version>_wot_<client>.zip`, and
 * `core` for the pack, whose archive is `unicum.gg_<version>_wot_<client>.zip`.
 *
 * The mod repo holds the same table in `tools/mods.py` and is where a page is
 * born; this one exists because the release names its archives by mod and not
 * by page number. A key with no archive in the release is skipped, so adding a
 * mod here before it ships costs nothing.
 *
 * Override with `WGMODS_PAGES`, a JSON object, which is also how a page is
 * taken out of the run without a deploy.
 *
 * `core` comes from `pack` and not from a second literal: `WGMODS_MOD_ID`
 * already names the pack, and the two written apart would let a deploy log in
 * against one page and publish to another.
 */
function pages(pack: number): Record<string, number> {
  const given = optional("WGMODS_PAGES");
  if (!given) {
    return { core: pack, statistics: 8265, twitch: 8266, reload: 8264, skirmish: 8267, minimap: 8311 };
  }
  const parsed = JSON.parse(given) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(parsed).map(([key, id]) => [key, Number(id)]));
}

const pack = Number(optional("WGMODS_MOD_ID") ?? 7928);

export const config = {
  /** The pack on wgmods.net, which is also `pages.core`. */
  modId: pack,
  /** Every page this publishes to, by mod key. */
  pages: pages(pack),
  /** The Wargaming realm the account logs in on, as wgmods spells it. */
  realm: optional("WGMODS_REALM") ?? "eu",
  /** The repository whose releases are published. */
  repository: optional("GITHUB_REPOSITORY") ?? "unicum-gg/unicum.gg-mod",
  /** Shared with release.yml, which signs each publish request with it. */
  webhookSecret: required("PUBLISH_WEBHOOK_SECRET"),
  /** Opens the remote browser: /login?token=... */
  loginToken: required("LOGIN_TOKEN"),
  /** This service's public address, for the link sent when a login is needed. */
  publicUrl: required("PUBLIC_URL").replace(/\/$/, ""),
  /** Where the alerts go. Unset, they only reach the log. */
  discordWebhook: optional("DISCORD_WEBHOOK_URL"),
  /** The browser profile and the state file. A volume: it IS the session. */
  dataDir: optional("DATA_DIR") ?? "/data",
  port: Number(optional("PORT") ?? 3000),
  /** The VNC bridge started by the entrypoint, never published. */
  websockifyPort: Number(optional("WEBSOCKIFY_PORT") ?? 6080),
  /** The noVNC client the image ships. */
  novncDir: optional("NOVNC_DIR") ?? "/usr/share/novnc",
};
