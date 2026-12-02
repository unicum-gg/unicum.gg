import type { ClanGlobalMapView, ClanStrongholdView } from "@unicum.gg/shared";

// Pure, framework-free clan tab definitions shared by the server page (which
// renders the active section/mode) and the client nav. Kept out of the
// "use client" `tabs-nav.tsx` so these stay callable from Server Components.
//
// The page has two nav axes, but they don't multiply: a mode is only reachable
// from Overview, so every reachable state is a single URL segment.
//
//   /eu/clans/FAME               Overview + Random Battles (the default)
//   /eu/clans/FAME/stronghold    Overview + Stronghold
//   /eu/clans/FAME/clan-wars     Overview + Clan Wars
//   /eu/clans/FAME/onslaught     Overview + Onslaught
//   /eu/clans/FAME/maneuvers     Overview + Maneuvers
//   /eu/clans/FAME/tanks         Tanks
//   /eu/clans/FAME/tournaments   Tournaments
//   /eu/clans/FAME/manage        Manage (a tool, kept out of the index)
//
// They used to be `?section=` / `?tab=` query params, which meant one indexable
// page per clan instead of one per mode, and metadata frozen on whatever the
// page was loaded with (Next never re-renders on a `pushState`).
export enum ClanSection {
  Overview = "overview",
  Tanks = "tanks",
  /** The tactics this clan is credited on, filed from the map pages. */
  Videos = "videos",
  /** Every tournament the clan has fielded a team in. */
  Tournaments = "tournaments",
  // The Stronghold boost console. Visitors see a teaser; the controls only
  // render for officers of this clan, checked client-side.
  Manage = "manage",
}

export enum ClanMode {
  RandomBattles = "random",
  Stronghold = "stronghold",
  ClanWars = "clan-wars",
  /** The ranked 7v7 mode, read off our fold of its player board by clan. */
  Onslaught = "onslaught",
  /** The recurring Stronghold clan event, read off our capture of its boards. */
  Maneuvers = "maneuvers",
}

/** A reachable (section, mode) pair, and the segment that addresses it. The
 * default pair lives at the bare clan path, hence the null segment. */
export type ClanView = {
  section: ClanSection;
  mode: ClanMode;
  segment: string | null;
  label: string;
};

export const CLAN_VIEWS: ClanView[] = [
  {
    section: ClanSection.Overview,
    mode: ClanMode.RandomBattles,
    segment: null,
    label: "Random Battles",
  },
  {
    section: ClanSection.Overview,
    mode: ClanMode.Stronghold,
    segment: "stronghold",
    label: "Stronghold",
  },
  {
    section: ClanSection.Overview,
    mode: ClanMode.ClanWars,
    segment: "clan-wars",
    label: "Clan Wars",
  },
  {
    section: ClanSection.Overview,
    mode: ClanMode.Onslaught,
    segment: "onslaught",
    label: "Onslaught",
  },
  {
    section: ClanSection.Overview,
    mode: ClanMode.Maneuvers,
    segment: "maneuvers",
    label: "Maneuvers",
  },
  {
    section: ClanSection.Tanks,
    mode: ClanMode.RandomBattles,
    segment: "tanks",
    label: "Tanks",
  },
  {
    section: ClanSection.Videos,
    mode: ClanMode.RandomBattles,
    segment: "videos",
    label: "Videos",
  },
  {
    section: ClanSection.Tournaments,
    mode: ClanMode.RandomBattles,
    segment: "tournaments",
    label: "Tournaments",
  },
  {
    section: ClanSection.Manage,
    mode: ClanMode.RandomBattles,
    segment: "manage",
    label: "Manage",
  },
];

/** Sections in top-row order. Ids only: the nav reads their wording from
 * `components/clans/detail/tabs`. The MODES beside them keep their labels,
 * because those are Wargaming's names for a game mode and are looked up in
 * `game/vocabulary` instead. */
export const CLAN_SECTIONS: ClanSection[] = [
  ClanSection.Overview,
  ClanSection.Tanks,
  ClanSection.Videos,
  ClanSection.Tournaments,
  ClanSection.Manage,
];

/** Modes in bottom-row order (only shown under Overview). */
export const CLAN_MODES = CLAN_VIEWS.filter(
  (v) => v.section === ClanSection.Overview,
).map((v) => ({ id: v.mode, label: v.label }));

function hrefFor(basePath: string, view: ClanView): string {
  return view.segment ? `${basePath}/${view.segment}` : basePath;
}

/** The view at the bare clan path: Overview, Random Battles. */
export const DEFAULT_CLAN_VIEW: ClanView = CLAN_VIEWS[0];

/** The Manage view, for callers that link straight to it (the boost teaser's
 * login round-trip needs it as a return destination). */
export const MANAGE_CLAN_VIEW: ClanView = CLAN_VIEWS.find(
  (v) => v.section === ClanSection.Manage,
) as ClanView;

/** This view's URL, given the clan's base path. */
export function clanViewHref(basePath: string, view: ClanView): string {
  return hrefFor(basePath, view);
}

/** The view a route segment addresses, or null when it is not one of ours (a
 * `/vs/` comparison, or a typo). */
export function clanViewFromSegment(
  segment: string | undefined,
): ClanView | null {
  return CLAN_VIEWS.find((v) => v.segment === (segment ?? null)) ?? null;
}

/** Switching section lands on that section's default mode: with one segment per
 * reachable state, Overview always means Random Battles. */
export function clanSectionHref(basePath: string, section: ClanSection): string {
  const view = CLAN_VIEWS.find((v) => v.section === section);
  return view ? hrefFor(basePath, view) : basePath;
}

/** A mode is only reachable from Overview, so selecting one always lands
 * there. */
export function clanModeHref(basePath: string, mode: ClanMode): string {
  const view = CLAN_VIEWS.find(
    (v) => v.section === ClanSection.Overview && v.mode === mode,
  );
  return view ? hrefFor(basePath, view) : basePath;
}

/** What the page knows about each mode, enough to tell whether the clan has
 * played it. A null count is one the server could not read. */
export type ClanModeSignals = {
  stronghold: ClanStrongholdView;
  clanWars: ClanGlobalMapView;
  maneuversEditions: number | null;
  onslaughtSeasons: number | null;
};

function anyBattles(values: (number | null)[]): boolean {
  return values.some((v) => (v ?? 0) > 0);
}

/** Whether the clan has a battle, a standing or a season in this mode. Random
 * Battles is the overview itself and is always there. A count the server could
 * not read counts as played, so a failed read never hides a tab it cannot
 * judge. */
export function hasPlayedClanMode(
  signals: ClanModeSignals,
  mode: ClanMode,
): boolean {
  switch (mode) {
    case ClanMode.RandomBattles:
      return true;
    case ClanMode.Stronghold: {
      const s = signals.stronghold.latest;
      return (
        s != null &&
        anyBattles([
          s.skirmishBattlesT6,
          s.skirmishBattlesT8,
          s.skirmishBattlesT10,
          s.skirmishBattlesT11,
          s.advancesBattlesT10,
        ])
      );
    }
    case ClanMode.ClanWars: {
      const g = signals.clanWars.latest;
      return (
        g != null &&
        anyBattles([g.gmBattlesT6, g.gmBattlesT8, g.gmBattlesT10])
      );
    }
    case ClanMode.Maneuvers:
      return (signals.maneuversEditions ?? 1) > 0;
    case ClanMode.Onslaught:
      return (signals.onslaughtSeasons ?? 1) > 0;
  }
}

/** The modes the mode row offers: the ones the clan has played, plus the one
 * being read, so a link to an empty one stays readable. The same rule as the
 * player profile's mode row: an empty mode tab is the same line on every clan
 * that never played it, and a row of them crowds out the ones that say
 * something. */
export function availableClanModes(
  signals: ClanModeSignals,
  current: ClanMode,
): ClanMode[] {
  return CLAN_MODES.map((m) => m.id).filter(
    (mode) => mode === current || hasPlayedClanMode(signals, mode),
  );
}
