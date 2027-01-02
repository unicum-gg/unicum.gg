import { pathcat } from "pathcat";
// The narrow path rather than the barrel: the barrel reaches `env.ts`, whose
// validation throws without variables, and this module is pure path building
// that a unit test has to be able to import.
import { StrongholdTier } from "@unicum.gg/shared/constants/stronghold";
import {
  calendarMonthSegments,
  type CalendarMonth,
} from "@unicum.gg/shared/wot/calendar-month";
import { Region } from "@unicum.gg/wargaming";

/**
 * Escape the two characters App Router reads as a dynamic segment.
 *
 * A nickname is the player's, not ours, and Wargaming allows brackets in it.
 * `next/link` parses its own href, so `/cn/players/[钢铁洪流]` is read as the
 * route PATTERN `[nickname]` and throws "Dynamic href found in <Link>",
 * taking down the whole page that rendered the link rather than that one
 * link. Chinese players bracket their tag constantly, which is where this
 * surfaced, but nothing about it is regional: one EU nickname shaped that way
 * does the same.
 *
 * Only the brackets are escaped. `pathcat` encodes nothing at all, and every
 * other character a nickname may hold already travels fine, so encoding the
 * whole segment would rewrite thousands of working URLs to fix two
 * characters.
 */
function segment(value: string): string {
  return value.replace(/\[/g, "%5B").replace(/\]/g, "%5D");
}

const ROUTES = {
  NONE: "#",
  INDEX: "/",

  // - API reference (region-less)
  DOCS: "/docs",

  // - Discord bot landing page
  BOT: "/bot",

  // - MCP server landing page
  MCP: "/mcp",

  // - World of Tanks client mods: the catalogue (the pack first), and one page
  //   per mod keyed by the mod repository's own key (`ModKey`)
  MODS: "/mods",
  MOD: (key: string) => `/mods/${key}`,

  // - Auth: Wargaming.net ID sign-in. The region rides as a query param (WG
  //   rejects a query string on the callback path, not on this start URL).
  //   `callbackURL` is the same-origin path to land on once logged in (e.g.
  //   `/api/connect/twitch` to chain straight into linking Twitch).
  //   Built with URLSearchParams rather than `pathcat` like the rest of this
  //   file, because `pathcat` concatenates query values verbatim: a
  //   `callbackURL` carrying its own query (`/eu/maps/x?view=onslaught`) would
  //   spill its params into ours, truncating the destination at the second `?`
  //   and, if one of them happened to be named `region`, overriding the region
  //   the player just picked in the login modal.
  AUTH_SIGN_IN: (region: Region, callbackURL?: string) => {
    const query = new URLSearchParams({ region });
    if (callbackURL) query.set("callbackURL", callbackURL);
    return `/api/auth/sign-in/wargaming?${query.toString()}`;
  },

  // - Home
  HOME: (region: Region) =>
    region === Region.EU ? "/" : pathcat("/:region", { region }),

  // - Coverage (per region)
  COVERAGE: (region: Region) =>
    region === Region.EU
      ? "/coverage"
      : pathcat("/:region/coverage", { region }),
  // The usage tab is the same figures on every server (the site, the mod and
  // the bot are each one product), so its canonical is the region-less one.
  COVERAGE_USAGE: (region: Region) =>
    region === Region.EU
      ? "/coverage/usage"
      : pathcat("/:region/coverage/usage", { region }),

  // - Support (region-less)
  SUPPORT: "/support",

  // - AI chat (region-less: the server is a setting of the question, not of
  //   the page; a conversation is `?c=<id>` so one static page serves them all)
  CHAT: "/chat",
  /** One conversation. Served by the `/chat` page itself (see `proxy.ts`),
   * so a conversation never becomes a page of its own in the ISR cache. */
  CHAT_CONVERSATION: (id: string) => `/chat/${encodeURIComponent(id)}`,

  // - Legal (region-less: one publisher, one set of rules for every server)
  COMPANY: "/company",
  PRIVACY: "/privacy",
  TERMS: "/terms",

  // - Glossary (region-less by design: a definition reads the same on every
  //   server, so one URL per term rather than three of the same page).
  BADGES: "/badges",
  GLOSSARY: "/glossary",
  GLOSSARY_TERM: (slug: string) => pathcat("/glossary/:slug", { slug }),
  GLOSSARY_CATEGORY: (category: string) =>
    pathcat("/glossary/category/:category", { category }),

  // - Players
  PLAYERS: (region: Region) =>
    region === Region.EU ? "/players" : pathcat("/:region/players", { region }),
  PLAYERS_RAMPAGE: (region: Region) =>
    region === Region.EU
      ? "/players/rampage"
      : pathcat("/:region/players/rampage", { region }),
  PLAYERS_ONSLAUGHT: (region: Region) =>
    region === Region.EU
      ? "/players/onslaught"
      : pathcat("/:region/players/onslaught", { region }),
  // Maneuvers, the recurring Stronghold clan event. Mirrors Onslaught: a player
  // board filed under /players (reached from the player mode tabs) and a clan
  // board under /clans, each wearing its own section's chrome rather than a
  // page of its own. The two are one edition read from two angles, so each page
  // links across to the other.
  PLAYERS_MANEUVERS: (region: Region) =>
    region === Region.EU
      ? "/players/maneuvers"
      : pathcat("/:region/players/maneuvers", { region }),
  CLANS_MANEUVERS: (region: Region) =>
    region === Region.EU
      ? "/clans/maneuvers"
      : pathcat("/:region/clans/maneuvers", { region }),
  // The Onslaught board read by clan. Wargaming ranks players only, so this is
  // our own fold of the season's standings, filed under /clans beside the
  // Maneuvers clan board and linked across to the player board.
  CLANS_ONSLAUGHT: (region: Region) =>
    region === Region.EU
      ? "/clans/onslaught"
      : pathcat("/:region/clans/onslaught", { region }),
  // The competitive rating: a skill rating per player learned from every 7v7
  // Onslaught tournament match we mirror, and the clans ranked on their best
  // seven. Filed under /players and /clans like the Onslaught and Maneuvers
  // boards, each linking across to the other.
  PLAYERS_TOURNAMENTS: (region: Region) =>
    region === Region.EU
      ? "/players/tournaments"
      : pathcat("/:region/players/tournaments", { region }),
  CLANS_TOURNAMENTS: (region: Region) =>
    region === Region.EU
      ? "/clans/tournaments"
      : pathcat("/:region/clans/tournaments", { region }),
  // The Marks of Excellence board: who holds the most three-mark guns. Its own
  // section rather than a sort of the overall board, because it ranks a count
  // of achievements rather than a career average and the two put entirely
  // different people on top.
  PLAYERS_MARKS: (region: Region) =>
    region === Region.EU
      ? "/players/marks"
      : pathcat("/:region/players/marks", { region }),
  PLAYERS_MARKS_BY_LANGUAGE: (
    region: Region,
    language: string,
    strict: boolean = false,
  ) => {
    const base =
      region === Region.EU
        ? pathcat("/players/marks/lang/:language", { language })
        : pathcat("/:region/players/marks/lang/:language", { region, language });
    return strict ? `${base}/strict` : base;
  },
  // The tanks board: who has played the most tanks, in total and per tier.
  PLAYERS_TANKS: (region: Region) =>
    region === Region.EU
      ? "/players/tanks"
      : pathcat("/:region/players/tanks", { region }),
  PLAYERS_TANKS_BY_LANGUAGE: (
    region: Region,
    language: string,
    strict: boolean = false,
  ) => {
    const base =
      region === Region.EU
        ? pathcat("/players/tanks/lang/:language", { language })
        : pathcat("/:region/players/tanks/lang/:language", { region, language });
    return strict ? `${base}/strict` : base;
  },
  // The streamers board: every Twitch streamer linked to an account.
  PLAYERS_STREAMERS: (region: Region) =>
    region === Region.EU
      ? "/players/streamers"
      : pathcat("/:region/players/streamers", { region }),
  // Active players with no clan, the clanless board. A signed-in member of a
  // clan sees it ranked for that clan, in the browser, so the address stays
  // one static page.
  PLAYERS_CLANLESS: (region: Region) =>
    region === Region.EU
      ? "/players/clanless"
      : pathcat("/:region/players/clanless", { region }),
  PLAYERS_CLANLESS_BY_LANGUAGE: (region: Region, language: string) =>
    region === Region.EU
      ? pathcat("/players/clanless/lang/:language", { language })
      : pathcat("/:region/players/clanless/lang/:language", {
          region,
          language,
        }),
  PLAYERS_BY_LANGUAGE: (
    region: Region,
    language: string,
    strict: boolean = false,
  ) => {
    const base =
      region === Region.EU
        ? pathcat("/players/lang/:language", { language })
        : pathcat("/:region/players/lang/:language", { region, language });
    return strict ? `${base}/strict` : base;
  },
  PLAYER: (region: Region, nickname: string) =>
    pathcat("/:region/players/:nickname", { region, nickname: segment(nickname) }),
  // A player's Rampage tab, so that leaderboard links straight to the
  // matching mode instead of the overview.
  PLAYER_RAMPAGE: (region: Region, nickname: string) =>
    pathcat("/:region/players/:nickname/rampage", { region, nickname: segment(nickname) }),
  // A player's Onslaught mode, so the Onslaught leaderboard links straight to
  // the matching mode instead of the overview, like Rampage above.
  PLAYER_ONSLAUGHT: (region: Region, nickname: string) =>
    pathcat("/:region/players/:nickname/onslaught", { region, nickname: segment(nickname) }),
  // A player's Maneuvers mode, which the Maneuvers board links to the same way.
  PLAYER_MANEUVERS: (region: Region, nickname: string) =>
    pathcat("/:region/players/:nickname/maneuvers", { region, nickname: segment(nickname) }),
  // A player's account-value tab, which is where a sign-in started from this
  // page has to land: the whole point of signing in there is to watch the
  // figure change, so sending the reader back to the home page would hide the
  // one thing they did it for.
  PLAYER_VALUE: (region: Region, nickname: string) =>
    pathcat("/:region/players/:nickname/value", { region, nickname: segment(nickname) }),
  // A player's Tournaments tab, where the winner's crest sends a reader: the
  // crest says they have won, this is the record of what.
  PLAYER_TOURNAMENTS: (region: Region, nickname: string) =>
    pathcat("/:region/players/:nickname/tournaments", { region, nickname: segment(nickname) }),
  // A clan's Maneuvers tab, which the Maneuvers clan board links to.
  CLAN_MANEUVERS: (region: Region, tag: string) =>
    pathcat("/:region/clans/:tag/maneuvers", { region, tag }),
  // A clan's Onslaught tab, which the Onslaught clan board links to.
  CLAN_ONSLAUGHT: (region: Region, tag: string) =>
    pathcat("/:region/clans/:tag/onslaught", { region, tag }),
  // A clan's Tournaments tab, the target of its own winner's crest.
  CLAN_TOURNAMENTS: (region: Region, tag: string) =>
    pathcat("/:region/clans/:tag/tournaments", { region, tag }),
  // One player's record on one vehicle, the game's Service Record. A URL of its
  // own rather than a panel state, so it can be linked, shared and reopened.
  PLAYER_TANK: (region: Region, nickname: string, slug: string) =>
    pathcat("/:region/players/:nickname/tanks/:slug", {
      region,
      nickname: segment(nickname),
      slug,
    }),
  COMPARE_PLAYERS: (region: Region, [first, ...rest]: string[]) =>
    pathcat("/:region/players/:first/vs/:rest", {
      region,
      first,
      rest: rest.map(encodeURIComponent).join("/"),
    }),

  // - Clans
  CLAN: (region: Region, tag: string) =>
    pathcat("/:region/clans/:tag", { region, tag }),
  // A clan's Stronghold mode page, optionally anchored to one tier's section, so
  // the stronghold boards link straight to the matching tier on the clan page.
  CLAN_STRONGHOLD: (region: Region, tag: string, tier?: StrongholdTier) => {
    const base = pathcat("/:region/clans/:tag/stronghold", { region, tag });
    return tier ? `${base}#${tier}` : base;
  },
  COMPARE_CLANS: (region: Region, [first, ...rest]: string[]) =>
    pathcat("/:region/clans/:first/vs/:rest", {
      region,
      first,
      rest: rest.map(encodeURIComponent).join("/"),
    }),
  CLANS: (region: Region) =>
    region === Region.EU ? "/clans" : pathcat("/:region/clans", { region }),

  // - Tanks. The catalogue keeps its short URL (one page per region, and its
  //   tab segments hang off this path), but an individual vehicle always
  //   carries its region — like a player or a clan. A tank's numbers are
  //   per-region (server averages, MoE thresholds, top players), so `/tanks/is-7`
  //   silently meant "the EU one" and served a second URL for the same page.
  //   `proxy.ts` redirects the region-less form onto the visitor's region.
  TANK: (region: Region, slug: string) =>
    pathcat("/:region/tanks/:slug", { region, slug }),
  // Vehicles side by side, the game's Compare Vehicles screen. Same shape as the
  // player and clan comparisons: the first vehicle owns the path, the rest hang
  // off `/vs`. Each column's build rides in the `setup` query param.
  COMPARE_TANKS: (region: Region, [first, ...rest]: string[]) =>
    pathcat("/:region/tanks/:first/vs/:rest", {
      region,
      first,
      rest: rest.map(encodeURIComponent).join("/"),
    }),
  TANKS: (region: Region) =>
    region === Region.EU ? "/tanks" : pathcat("/:region/tanks", { region }),
  TANKS_CHANGES: (region: Region) =>
    region === Region.EU
      ? "/tanks/changes"
      : pathcat("/:region/tanks/changes", { region }),
  // The community board. Sits directly under /tanks rather than under the
  // /tanks/all tab root, because it is not a view of the stats table: it is a
  // page about what players say, and its own landing.
  TANKS_COMMUNITY: (region: Region) =>
    region === Region.EU
      ? "/tanks/community"
      : pathcat("/:region/tanks/community", { region }),
  // - Maps. Same split as tanks: catalogue short, item regional. A map's
  //   geometry is worldwide, but the Clan Wars pool it belongs to is not.
  MAP: (region: Region, slug: string) =>
    pathcat("/:region/maps/:slug", { region, slug }),
  MAPS: (region: Region) =>
    region === Region.EU ? "/maps" : pathcat("/:region/maps", { region }),
  MAPS_CHANGES: (region: Region) =>
    region === Region.EU
      ? "/maps/changes"
      : pathcat("/:region/maps/changes", { region }),
  // The community board. Sits directly under /maps rather than under the
  // /maps/all tab root, for the same reason the vehicle one does: it is not a
  // view of the gallery, it is a page about what players say.
  MAPS_COMMUNITY: (region: Region) =>
    region === Region.EU
      ? "/maps/community"
      : pathcat("/:region/maps/community", { region }),

  // - Servers. The game's clusters and their population, which is a property of
  //   the region rather than of the game, so it is regional all the way down.
  SERVERS: (region: Region) =>
    region === Region.EU ? "/servers" : pathcat("/:region/servers", { region }),
  // - Calendar. The official calendar each portal publishes, which differs by
  //   region (an update reaches NA a day before EU), so regional too.
  CALENDAR: (region: Region) =>
    region === Region.EU ? "/calendar" : pathcat("/:region/calendar", { region }),
  // One month of it, as a page of its own: the year, then the month on two
  // digits (`/calendar/2027/01`), the only spelling the page answers without
  // redirecting.
  CALENDAR_MONTH: (region: Region, at: CalendarMonth) =>
    region === Region.EU
      ? pathcat("/calendar/:year/:month", calendarMonthSegments(at))
      : pathcat("/:region/calendar/:year/:month", { region, ...calendarMonthSegments(at) }),

  // - Tournaments. The landing shortens for EU like every other catalogue's
  //   does, Servers included, so the section has a URL without a region in it.
  //   A tournament itself stays regional all the way down: it is run on one
  //   realm and its teams are that realm's accounts.
  // - One battle, on the page it is shared by. Regional like a tournament: a
  //   battle was fought on one realm and its id is that realm's.
  BATTLE: (region: Region, id: string) =>
    pathcat("/:region/battles/:id", { region, id }),
  // One player's side of a battle: any of the thirty, so the URL says nothing
  // about who reported it. By account id, which a rename does not break.
  BATTLE_PLAYER: (region: Region, id: string, accountId: number) =>
    pathcat("/:region/battles/:id/players/:accountId", {
      region,
      id,
      accountId: String(accountId),
    }),
  TOURNAMENT: (region: Region, id: number | string) =>
    pathcat("/:region/tournaments/:id", { region, id: String(id) }),
  TOURNAMENTS: (region: Region) =>
    region === Region.EU
      ? "/tournaments"
      : pathcat("/:region/tournaments", { region }),
  // Every battle whose replay was archived, the catalogue a reader browses
  // replays in. Region-less on EU like the other sections; one battle keeps its
  // own regional page (`BATTLE`).
  /**
   * The replay catalogue: every server at once with no region, one server with
   * one.
   *
   * The one section whose region-less address is NOT Europe's, and it is a
   * consequence of what a replay is rather than an inconsistency left lying
   * around. A rating only compares within its own realm, so `/players` has to
   * mean one; a map, a vehicle and a damage figure mean the same thing on
   * every server, so there is nothing to compare within a realm and cutting
   * the catalogue four ways left one list and three pages that looked broken.
   * The page says which it is showing rather than leaving the address to.
   */
  BATTLES: (region: Region | null) =>
    region === null ? "/battles" : pathcat("/:region/battles", { region }),
  // `team` singular, mirroring the path Wargaming addresses a tournament team
  // on, so a habit from their site lands somewhere familiar.
  TOURNAMENT_TEAM: (region: Region, id: number | string, teamId: number | string) =>
    pathcat("/:region/tournaments/:id/team/:teamId", {
      region,
      id: String(id),
      teamId: String(teamId),
    }),
  STRONGHOLD: (region: Region, tier?: StrongholdTier) => {
    const base =
      region === Region.EU
        ? "/clans/stronghold"
        : pathcat("/:region/clans/stronghold", { region });
    return tier ? `${base}/${tier}` : base;
  },
  // The clan finder, the other side of the clanless board: clans with room for
  // one more, ranked for the signed-in player.
  CLANS_FINDER: (region: Region) =>
    region === Region.EU
      ? "/clans/finder"
      : pathcat("/:region/clans/finder", { region }),
  CLANS_FINDER_BY_LANGUAGE: (region: Region, language: string) =>
    region === Region.EU
      ? pathcat("/clans/finder/lang/:language", { language })
      : pathcat("/:region/clans/finder/lang/:language", { region, language }),
  CLANS_BY_LANGUAGE: (
    region: Region,
    language: string,
    strict: boolean = false,
  ) => {
    const base =
      region === Region.EU
        ? pathcat("/clans/lang/:language", { language })
        : pathcat("/:region/clans/lang/:language", { region, language });
    return strict ? `${base}/strict` : base;
  },
};

export default ROUTES;
