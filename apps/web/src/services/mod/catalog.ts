/**
 * The mods unicum.gg ships, one page each under `/mods/<key>`.
 *
 * Since 0.13.0 the mod is no longer one archive: a core every mod requires,
 * and one archive per mod with its own page on wgmods. The pack (all of them
 * in one install) is the core's own hub page, and is what `/mods` offers
 * first. The keys are the mod repository's own (`tools/mods.py`), so a URL
 * here names the same thing as the archive and the hub page there.
 *
 * Which of them a reader sees is not decided here. A mod is listed once its
 * wgmods page has a version Wargaming approved, which the hub's public API is
 * the only judge of (it answers 404 for a page with nothing approved yet), so
 * a mod shipping tonight appears on its own the day it is reviewed, and a page
 * waiting on review never leads anyone to a hub page they cannot open. The
 * one exception is `beforeHub`, a mod offered from the release alone while
 * its approval is hours away.
 *
 * What a mod is called stays here rather than in the locale tree: the titles
 * are the hub's, proper nouns a player searches for, the same reason
 * `APP.NAME` is not translated. Everything said ABOUT a mod is translated.
 */
export enum ModKey {
  Statistics = "statistics",
  Twitch = "twitch",
  Reload = "reload",
  Skirmish = "skirmish",
  Minimap = "minimap",
}

/** The pack's hub page, which is also the core's: every mod ships the core. */
export const PACK_HUB_ID = 7928;

export type ModScreenshot = {
  src: string;
  /** Key under the mod's own block in `app/mods/detail/page`, also the alt text. */
  caption: string;
  width: number;
  height: number;
};

export type ModEntry = {
  key: ModKey;
  /** The mod's name as the hub lists it, after "unicum.gg". */
  title: string;
  /** Its page on wgmods.net. */
  hub: number;
  /** The keys of its feature lines, under its block in the locale file. */
  features: string[];
  /**
   * Offered from the release while its hub page still waits on review, rather
   * than only once Wargaming has approved it. For a mod about to be approved:
   * the release already carries its archive, so the page can hand it over now
   * and simply stops saying nothing about the hub the day the hub answers.
   */
  beforeHub?: boolean;
  /** What its card in the catalogue shows, 16:9. */
  cover?: ModPicture;
  screenshots: ModScreenshot[];
};

export type ModPicture = { src: string; width: number; height: number };

// The hub's own pictures, as the mod repository ships them in `assets/hub`:
// the cover its listing shows, and its screenshots with their caption bar. The
// pack's older listing shots are 1920x1080.
const HUB_SHOT = { width: 1920, height: 884 };
const COVER = { width: 1200, height: 676 };
const PACK_SHOT = { width: 1920, height: 1080 };

/** In the order the mod repository ships them. */
export const MODS: readonly ModEntry[] = [
  {
    key: ModKey.Statistics,
    title: "Statistics",
    hub: 8265,
    beforeHub: true,
    features: ["battle", "results", "garage", "skirmish"],
    screenshots: [
      { src: "/mod/3-battle-players.jpg", caption: "shot-players", ...PACK_SHOT },
      { src: "/mod/4-battle-markers.jpg", caption: "shot-markers", ...PACK_SHOT },
    ],
  },
  {
    key: ModKey.Twitch,
    title: "Twitch",
    hub: 8266,
    features: ["battle-chat", "garage-panel", "write"],
    beforeHub: true,
    cover: { src: "/mods/twitch/cover.png", ...COVER },
    screenshots: [
      { src: "/mods/twitch/1-G8.jpg", caption: "shot-garage", ...HUB_SHOT },
      { src: "/mods/twitch/2-B7.jpg", caption: "shot-battle-chat", ...HUB_SHOT },
      { src: "/mods/twitch/3-S3.jpg", caption: "shot-settings", ...HUB_SHOT },
      { src: "/mods/twitch/4-B8.jpg", caption: "shot-write", ...HUB_SHOT },
    ],
  },
  {
    key: ModKey.Reload,
    title: "Reload Announcer",
    hub: 8264,
    features: ["after-shot", "magazines", "never-spams", "own-message"],
    beforeHub: true,
    cover: { src: "/mods/reload/cover.png", ...COVER },
    screenshots: [
      { src: "/mods/reload/1-B10.jpg", caption: "shot-chat", ...HUB_SHOT },
      { src: "/mods/reload/2-S4.jpg", caption: "shot-settings", ...HUB_SHOT },
    ],
  },
  {
    key: ModKey.Skirmish,
    title: "Detachment Sort",
    hub: 8267,
    features: ["dropdown", "orders", "remembers", "rows"],
    cover: { src: "/mods/skirmish/cover.png", ...COVER },
    screenshots: [
      { src: "/mods/skirmish/1-D2.jpg", caption: "shot-dropdown", ...HUB_SHOT },
      { src: "/mods/skirmish/2-D1.jpg", caption: "shot-list", ...HUB_SHOT },
      { src: "/mods/skirmish/3-S9.jpg", caption: "shot-settings", ...HUB_SHOT },
      { src: "/mods/skirmish/4-D3.jpg", caption: "shot-sorted", ...HUB_SHOT },
    ],
  },
  {
    key: ModKey.Minimap,
    title: "Player names on Minimap",
    hub: 8311,
    features: ["labels", "everywhere", "live", "alt"],
    cover: { src: "/mods/minimap/cover.png", ...COVER },
    screenshots: [
      { src: "/mods/minimap/1-B6.jpg", caption: "shot-player", ...HUB_SHOT },
      { src: "/mods/minimap/2-B12.jpg", caption: "shot-both", ...HUB_SHOT },
      { src: "/mods/minimap/3-S6.jpg", caption: "shot-settings", ...HUB_SHOT },
      { src: "/mods/minimap/4-B13.jpg", caption: "shot-vehicle", ...HUB_SHOT },
      { src: "/mods/minimap/5-S8.jpg", caption: "shot-settings-open", ...HUB_SHOT },
    ],
  },
];

/**
 * What a mod's card shows: its hub cover, else its first screenshot, else
 * nothing (a mod with neither gets a card of text alone).
 */
export function modCardPicture(mod: ModEntry): ModPicture | undefined {
  return mod.cover ?? mod.screenshots[0];
}

export function isModKey(value: string): value is ModKey {
  return (Object.values(ModKey) as string[]).includes(value);
}

export function modEntry(key: ModKey): ModEntry {
  return MODS.find((mod) => mod.key === key)!;
}

/** A hub page's public address. */
export function hubPageUrl(id: number): string {
  return `https://wgmods.net/${id}/`;
}
