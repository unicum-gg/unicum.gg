// Narrow paths rather than the barrel: it reaches `env.ts`, whose validation
// throws without variables, and this module is pure enough to unit test.
import { BattleType } from "@unicum.gg/shared/wot/maps/battle-types";
import { StrongholdTier } from "@unicum.gg/shared/constants/stronghold";
import { capabilityForPath } from "@unicum.gg/shared/regions/sections";
import { regionHas } from "@unicum.gg/shared/regions/capabilities";
import type { TranslateFunction } from "@onruntime/translations";
import type { Region } from "@unicum.gg/wargaming";
import ROUTES from "@/constants/routes";
import { TankTab, tankTabHref } from "@/components/tanks/list/tabs";
import { mapsTabHref } from "@/components/maps/list/tabs";
import { battleTypeName } from "@/components/game-name";

export type NavSectionId =
  | "players"
  | "clans"
  | "tanks"
  | "maps"
  | "tournaments"
  | "servers";

export type NavLink = {
  /** Stable key, region-independent, used to attach a navbar icon. */
  id: string;
  label: string;
  href: string;
  /** One line shown under the label in the navbar dropdown card. */
  description: string;
};

export type NavSection = {
  id: NavSectionId;
  /** The nav label, e.g. "Players". */
  label: string;
  links: NavLink[];
};

/**
 * The one place the site's sections and their sub-pages are declared, so the
 * navbar dropdowns and the footer columns list the same set: a new board or tab
 * is added here once and shows in both. Regional like everything catalogue, the
 * links carrying the reader's server rather than always EU. The footer reads
 * only `label`/`href`; `id` and `description` are for the navbar cards.
 *
 * Wording comes from `components/nav-sections`, keyed by the same stable `id`
 * the navbar icons are, so this file stays a pure, footer-safe data module and
 * the two consumers cannot end up naming a section differently. The labels it
 * `tGame` is `game/vocabulary`: the mode names are Wargaming's own words and
 * every language the game ships in has its own for them, so they are looked up
 * rather than written here (see `lib/game-vocabulary`).
 */
/**
 * Drop the links this region does not serve, and any section left empty.
 *
 * Read through `capabilityForPath`, the same table the proxy answers a URL
 * with and the sitemap decides what to publish from, rather than a second
 * list kept here: a menu offering what the proxy 404s is the one way those
 * can disagree where a reader notices, by clicking. China is what made it
 * visible, arriving without `Servers` or `Onslaught` while the navbar and the
 * footer still listed both, but nothing about it is regional.
 *
 * A link keeps its own region's prefix, so the prefix is taken off before the
 * lookup: the table is keyed on the route pattern (`/players/onslaught`),
 * which is what the URL reads as once the realm is removed. EU carries no
 * prefix at all, which the `startsWith` handles by matching nothing.
 */
function servedOnly(region: Region, sections: NavSection[]): NavSection[] {
  const prefix = `/${region}`;
  return sections
    .map((section) => ({
      ...section,
      links: section.links.filter((link) => {
        const pattern = link.href.startsWith(`${prefix}/`)
          ? link.href.slice(prefix.length)
          : link.href;
        const capability = capabilityForPath(pattern);
        return capability === null || regionHas(region, capability);
      }),
    }))
    .filter((section) => section.links.length > 0);
}

export function navSections(
  region: Region,
  t: TranslateFunction,
  tGame: TranslateFunction,
): NavSection[] {
  const tanks = ROUTES.TANKS(region);
  const maps = ROUTES.MAPS(region);
  return servedOnly(region, [
    {
      id: "players",
      label: t("sections.players"),
      links: [
        {
          id: "top-players",
          label: t("links.top-players.label"),
          href: ROUTES.PLAYERS(region),
          description: t("links.top-players.description"),
        },
        {
          id: "battles",
          label: t("links.battles.label"),
          // Every server, because that is what the section is. The region
          // selector narrows it once a reader is on the page.
          href: ROUTES.BATTLES(null),
          description: t("links.battles.description"),
        },
        {
          // Wargaming's own name for the mark level plus the board's subject,
          // like "Most tanks" beside it: the bare name read as a feature
          // rather than as a ranking. The name is looked up from the catalogue,
          // so it stays the game's word in every language.
          id: "players-marks",
          label: t("links.players-marks.label", { marks: tGame("marks.3") }),
          href: ROUTES.PLAYERS_MARKS(region),
          description: t("links.players-marks.description"),
        },
        {
          id: "players-tanks",
          label: t("links.players-tanks.label"),
          href: ROUTES.PLAYERS_TANKS(region),
          description: t("links.players-tanks.description"),
        },
        {
          id: "players-streamers",
          label: t("links.players-streamers.label"),
          href: ROUTES.PLAYERS_STREAMERS(region),
          description: t("links.players-streamers.description"),
        },
        {
          // The mode's name plus the board's subject, like Maneuvers below:
          // the clan half sits under Clans, and two bare "Onslaught" entries
          // would read as one listed twice.
          id: "players-onslaught",
          label: t("links.players-onslaught.label", {
            onslaught: tGame("player-modes.onslaught"),
          }),
          href: ROUTES.PLAYERS_ONSLAUGHT(region),
          description: t("links.players-onslaught.description"),
        },
        {
          // The mode's name from the catalogue plus the board's subject: the
          // clan board under Clans is the other half of the same event, and two
          // entries both reading "Maneuvers" looked like one listed twice.
          id: "players-maneuvers",
          label: t("links.players-maneuvers.label", {
            maneuvers: tGame("battle-formats.maneuvers"),
          }),
          href: ROUTES.PLAYERS_MANEUVERS(region),
          description: t("links.players-maneuvers.description"),
        },
        {
          // The player half of the competitive rating, read from tournaments.
          id: "players-tournaments",
          label: t("links.players-tournaments.label"),
          href: ROUTES.PLAYERS_TOURNAMENTS(region),
          description: t("links.players-tournaments.description"),
        },
        {
          // The mode's name plus the board's subject, like Onslaught and
          // Maneuvers above it.
          id: "players-rampage",
          label: t("links.players-rampage.label", {
            rampage: tGame("player-modes.rampage"),
          }),
          href: ROUTES.PLAYERS_RAMPAGE(region),
          description: t("links.players-rampage.description"),
        },
        {
          // The other side of the clan finder under Clans: the same pairing,
          // read by a clan looking for players.
          id: "players-clanless",
          label: t("links.players-clanless.label"),
          href: ROUTES.PLAYERS_CLANLESS(region),
          description: t("links.players-clanless.description"),
        },
      ],
    },
    {
      id: "clans",
      label: t("sections.clans"),
      links: [
        {
          id: "top-clans",
          label: t("links.top-clans.label"),
          href: ROUTES.CLANS(region),
          description: t("links.top-clans.description"),
        },
        {
          id: "advances",
          label: tGame(`stronghold-tiers.${StrongholdTier.Advances}`),
          href: ROUTES.STRONGHOLD(region, StrongholdTier.Advances),
          description: t("links.advances.description"),
        },
        {
          id: "stronghold",
          label: tGame("features.stronghold"),
          href: ROUTES.STRONGHOLD(region, StrongholdTier.T10),
          description: t("links.stronghold.description"),
        },
        {
          // The mode's name plus the board's subject, so it does not read as the
          // player board listed twice. Before Maneuvers, in the order the
          // Players section lists the two events.
          id: "clans-onslaught",
          label: t("links.clans-onslaught.label", {
            onslaught: tGame("player-modes.onslaught"),
          }),
          href: ROUTES.CLANS_ONSLAUGHT(region),
          description: t("links.clans-onslaught.description"),
        },
        {
          id: "clans-tournaments",
          label: t("links.clans-tournaments.label"),
          href: ROUTES.CLANS_TOURNAMENTS(region),
          description: t("links.clans-tournaments.description"),
        },
        {
          id: "clans-maneuvers",
          label: t("links.clans-maneuvers.label", {
            maneuvers: tGame("battle-formats.maneuvers"),
          }),
          href: ROUTES.CLANS_MANEUVERS(region),
          description: t("links.clans-maneuvers.description"),
        },
        {
          id: "clan-finder",
          label: t("links.clan-finder.label"),
          href: ROUTES.CLANS_FINDER(region),
          description: t("links.clan-finder.description"),
        },
      ],
    },
    {
      id: "tanks",
      label: t("sections.tanks"),
      links: [
        {
          id: "tank-performances",
          label: t("links.tank-performances.label"),
          href: tankTabHref(tanks, TankTab.Performances),
          description: t("links.tank-performances.description"),
        },
        {
          id: "tank-specs",
          label: t("links.tank-specs.label"),
          href: tankTabHref(tanks, TankTab.Specifications),
          description: t("links.tank-specs.description"),
        },
        {
          id: "tank-economics",
          label: t("links.tank-economics.label"),
          href: tankTabHref(tanks, TankTab.Economics),
          description: t("links.tank-economics.description"),
        },
        {
          id: "tank-moe",
          label: tGame("features.marks-of-excellence"),
          href: tankTabHref(tanks, TankTab.MarksOfExcellence),
          description: t("links.tank-moe.description"),
        },
        {
          id: "tank-mom",
          label: tGame("features.marks-of-mastery"),
          href: tankTabHref(tanks, TankTab.MarksOfMastery),
          description: t("links.tank-mom.description"),
        },
        {
          id: "tank-changes",
          label: t("links.tank-changes.label"),
          href: ROUTES.TANKS_CHANGES(region),
          description: t("links.tank-changes.description"),
        },
        {
          id: "tank-community",
          label: t("links.tank-community.label"),
          href: ROUTES.TANKS_COMMUNITY(region),
          description: t("links.tank-community.description"),
        },
        {
          id: "tank-videos",
          label: t("links.tank-videos.label"),
          href: tankTabHref(tanks, TankTab.Videos),
          description: t("links.tank-videos.description"),
        },
      ],
    },
    {
      id: "tournaments",
      label: t("sections.tournaments"),
      links: [
        {
          id: "all-tournaments",
          // Just "Tournaments": the section holds one page, so it is folded
          // into another column in the footer and "All" qualifies nothing.
          label: t("links.all-tournaments.label"),
          href: ROUTES.TOURNAMENTS(region),
          description: t("links.all-tournaments.description"),
        },
      ],
    },
    {
      id: "maps",
      label: t("sections.maps"),
      links: [
        {
          id: "all-maps",
          label: t("links.all-maps.label"),
          href: maps,
          description: t("links.all-maps.description"),
        },
        ...[
          { type: BattleType.Random, id: "maps-random" },
          { type: BattleType.Frontline, id: "maps-frontline" },
          { type: BattleType.Onslaught, id: "maps-onslaught" },
          { type: BattleType.OnslaughtNight, id: "maps-onslaught-night" },
          { type: BattleType.GrandBattle, id: "maps-grand-battle" },
          { type: BattleType.ClanWars, id: "maps-clan-wars" },
        ].map(({ type, id }) => ({
          id,
          label: battleTypeName(type, tGame),
          href: mapsTabHref(maps, type),
          description: t("links.battle-type.description", {
            type: battleTypeName(type, tGame),
          }),
        })),
        {
          id: "map-changes",
          label: t("links.map-changes.label"),
          href: ROUTES.MAPS_CHANGES(region),
          description: t("links.map-changes.description"),
        },
        {
          id: "map-community",
          label: t("links.map-community.label"),
          href: ROUTES.MAPS_COMMUNITY(region),
          description: t("links.map-community.description"),
        },
      ],
    },
    {
      // One page for now. It is its own section rather than a link tucked under
      // Players because it is about the servers, not about who is on them, and
      // because the per-server pages it will grow have nowhere else to hang.
      id: "servers",
      label: t("sections.servers"),
      links: [
        {
          id: "servers-population",
          // Read on its own in the footer's list, away from the "Servers"
          // heading that used to carry the context, so it names the subject.
          label: t("links.servers-population.label"),
          href: ROUTES.SERVERS(region),
          description: t("links.servers-population.description"),
        },
      ],
    },
  ]);
}
