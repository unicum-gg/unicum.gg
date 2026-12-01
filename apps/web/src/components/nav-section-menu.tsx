"use client";


import type { ReactNode } from "react";
import { usePathname } from "@/hooks/use-pathname";
import { MarksOfExcellenceIcon } from "@/components/icons/marks-of-excellence";
import { OnslaughtIcon } from "@/components/icons/onslaught";
import { RampageIcon } from "@/components/icons/rampage";
import { ManeuversIcon } from "@/components/icons/maneuvers";
import { StrongholdIcon } from "@/components/icons/stronghold";
import { ClanWarsIcon } from "@/components/icons/clan-wars";
import { FrontlineIcon } from "@/components/icons/frontline";
import { GrandBattleIcon } from "@/components/icons/grand-battle";
import { RandomBattleIcon } from "@/components/icons/random-battle";
import { regionFromPathname } from "@unicum.gg/wargaming";
import {
  ChartLineUpIcon,
  ChatsCircleIcon,
  CoinsIcon,
  FilmSlateIcon,
  FlagBannerIcon,
  GarageIcon,
  GaugeIcon,
  HandshakeIcon,
  MapTrifoldIcon,
  MedalIcon,
  MoonStarsIcon,
  PencilRulerIcon,
  RankingIcon,
  ScalesIcon,
  StarIcon,
  TrophyIcon,
  TwitchLogoIcon,
  UserPlusIcon,
  UsersThreeIcon,
  VideoCameraIcon,
} from "@phosphor-icons/react/dist/ssr";
import { NavMoreMenu } from "@/components/nav-more-menu";
import { navSections, type NavSectionId } from "@/components/nav-sections";
import { useRegion } from "@/hooks/use-region";
import { useTranslation } from "@/hooks/use-translation";

/** An icon per sub-link, keyed by its stable `navSections` id. Kept here rather
 * than in `navSections` so that file stays a plain, footer-safe data module.
 * Exported for the sidebar, which draws the same links with the same icons. */
export const NAV_LINK_ICON: Record<string, ReactNode> = {
  "top-players": <TrophyIcon />,
  battles: <FilmSlateIcon />,
  // The same glyph the vehicles' own Marks of Excellence page carries: one
  // subject, one icon, whichever section a reader comes at it from.
  "players-marks": <MarksOfExcellenceIcon />,
  "players-tanks": <GarageIcon />,
  "players-streamers": <TwitchLogoIcon />,
  "players-onslaught": <OnslaughtIcon />,
  "players-rampage": <RampageIcon />,
  // One glyph for the event on both boards, like the marks above.
  "players-maneuvers": <ManeuversIcon />,
  "clans-maneuvers": <ManeuversIcon />,
  "clans-onslaught": <OnslaughtIcon />,
  // The two sides of one pairing: a hand offered from the clan, a seat for
  // the player.
  "clan-finder": <HandshakeIcon />,
  "players-clanless": <UserPlusIcon />,
  // One glyph for the rating on both boards, like the events above.
  "players-tournaments": <MedalIcon />,
  "clans-tournaments": <MedalIcon />,
  "top-clans": <UsersThreeIcon />,
  stronghold: <StrongholdIcon />,
  advances: <FlagBannerIcon />,
  "tank-performances": <ChartLineUpIcon />,
  "tank-specs": <GaugeIcon />,
  "tank-economics": <CoinsIcon />,
  "tank-moe": <MarksOfExcellenceIcon />,
  "tank-mom": <StarIcon />,
  "tank-changes": <ScalesIcon />,
  "tank-community": <ChatsCircleIcon />,
  "tank-videos": <VideoCameraIcon />,
  "all-maps": <MapTrifoldIcon />,
  "maps-random": <RandomBattleIcon />,
  "maps-frontline": <FrontlineIcon />,
  "maps-onslaught": <OnslaughtIcon />,
  "maps-onslaught-night": <MoonStarsIcon />,
  "maps-grand-battle": <GrandBattleIcon />,
  "maps-clan-wars": <ClanWarsIcon />,
  "map-changes": <PencilRulerIcon />,
  "map-community": <ChatsCircleIcon />,
  "all-tournaments": <RankingIcon />,
};

/**
 * A navbar section as a dropdown, rendered through the exact same `NavMoreMenu`
 * as the "More" menu (icon + title + description cards, force-mounted for
 * crawlability). The only difference is the data: region-aware sub-pages from
 * `navSections`, the one source the footer reads too.
 */
export function NavSectionMenu({ section }: { section: NavSectionId }) {
  const { region } = useRegion();
  const pathname = usePathname();
  const { t } = useTranslation("components/nav-sections");
  const { t: tGame } = useTranslation("game/vocabulary");
  const data = navSections(region, t, tGame).find((s) => s.id === section);
  if (!data) return null;

  // Active when the section segment matches, region prefix aside, like the
  // plain section link did: `/players`, `/eu/players`, `/asia/players` all
  // light up Players.
  const segments = pathname.split("/").filter(Boolean);
  const segIdx = regionFromPathname(pathname) === null ? 0 : 1;
  const active = segments[segIdx] === section;

  return (
    <NavMoreMenu
      id={section}
      text={data.label}
      active={active}
      items={data.links.map((link) => ({
        text: link.label,
        description: link.description,
        url: link.href,
        icon: NAV_LINK_ICON[link.id] ?? null,
      }))}
    />
  );
}
