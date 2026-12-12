"use client";

import type { ReactNode } from "react";
import {
  ChartDonutIcon,
  DiscordLogoIcon,
  GithubLogoIcon,
  HeartbeatIcon,
} from "@phosphor-icons/react/dist/ssr";
import { navSections } from "@/components/nav-sections";
import { NAV_LINK_ICON } from "@/components/nav-section-menu";
import { useMoreFamilies } from "@/components/nav-more";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { useRegion } from "@/hooks/use-region";
import { useTranslation } from "@/hooks/use-translation";

export type SidebarLink = {
  id: string;
  /** A node rather than a string so the API reference can pass fumadocs' own
   * endpoint names, which carry the method badge after the title. */
  label: ReactNode;
  href: string;
  icon: ReactNode;
  /** One line under the label, for the featured entries only. */
  description?: string;
  /** Another site, opened in a new tab. */
  external?: boolean;
};

/**
 * What the sidebar leads with, above the index: the parts of the site nobody
 * else offers in one place. Replays are a whole site's worth on their own, the
 * mod is what feeds them, and the tournaments are an archive Wargaming's own
 * pages cannot be searched by player. Listed once, here, and left out of the
 * groups below so no entry reads twice.
 */
const FEATURED = ["chat", "battles", "mod", "tournaments"] as const;

export type SidebarGroup = {
  id: string;
  label: string;
  links: SidebarLink[];
};

/**
 * Every page the navigation offers: the featured entries first, then titled
 * groups, the four catalogue sections from `navSections`, the "More" menu's
 * two families, and the project's own pages last, which only the footer's
 * columns used to link before the sidebar took their place.
 *
 * Tournaments and Servers are sections of one link each in `navSections`, which
 * the footer reads, and the "Game" family already holds both, so they are not
 * repeated as groups of their own here.
 */
export function useSidebarGroups(): {
  featured: SidebarLink[];
  groups: SidebarGroup[];
} {
  const { region } = useRegion();
  const { t } = useTranslation("components/nav-sections");
  const { t: tGame } = useTranslation("game/vocabulary");
  const { t: tSidebar } = useTranslation("components/sidebar");
  const { t: tFooter } = useTranslation("components/footer");
  const { tools, game } = useMoreFamilies();
  const sectionLinks = navSections(region, t, tGame);

  const isFeatured = (id: string) => (FEATURED as readonly string[]).includes(id);
  // The site's own badges are about the project, not the game, so they sit in
  // the project group rather than the "More" menu's game family.
  const isProject = (id: string) => id === "badges";

  const sections = sectionLinks
    .filter((section) => section.links.length > 1)
    .map((section) => ({
      id: section.id,
      label: section.label,
      links: section.links
        .filter((link) => !isFeatured(link.id))
        .map((link) => ({
          id: link.id,
          label: link.label,
          href: link.href,
          icon: NAV_LINK_ICON[link.id] ?? null,
        })),
    }));

  const family = (id: string, items: typeof tools): SidebarGroup => ({
    id,
    label: tSidebar(`groups.${id}`),
    links: items
      .filter((item) => !isFeatured(item.id) && !isProject(item.id))
      .map((item) => ({
        id: item.id,
        label: item.text,
        href: item.url,
        icon: item.icon,
      })),
  });

  // Each featured entry is read from wherever the site already names it, so
  // its wording and translations are the ones the menus carry.
  const battles = sectionLinks
    .flatMap((section) => section.links)
    .find((link) => link.id === "battles");
  const more = [...tools, ...game];
  const fromMore = (id: string): SidebarLink | null => {
    const item = more.find((entry) => entry.id === id);
    return item
      ? {
          id: item.id,
          label: item.text,
          href: item.url,
          icon: item.icon,
          description: item.description,
        }
      : null;
  };
  const featured = [
    battles && {
      id: battles.id,
      // "Replays" rather than "Battles": it is what the page holds, and the
      // word a player looking for one types.
      label: tSidebar("featured.replays"),
      href: battles.href,
      icon: NAV_LINK_ICON.battles,
      description: battles.description,
    },
    fromMore("chat"),
    fromMore("mod"),
    fromMore("tournaments"),
  ].filter((link): link is SidebarLink => Boolean(link));

  const project: SidebarGroup = {
    id: "project",
    label: tFooter("columns.project"),
    links: [
      ...more
        .filter((item) => isProject(item.id))
        .map((item) => ({
          id: item.id,
          label: item.text,
          href: item.url,
          icon: item.icon,
        })),
      // Not "Support us": it has a row of its own at the foot of the column
      // (`SidebarSupportRow`), in view however far the list is scrolled.
      {
        id: "coverage",
        label: tFooter("links.coverage"),
        href: ROUTES.COVERAGE(region),
        icon: <ChartDonutIcon />,
      },
      {
        id: "status",
        label: tFooter("links.status"),
        href: APP.EXTERNAL.STATUS,
        icon: <HeartbeatIcon />,
        external: true,
      },
      {
        id: "source",
        label: tFooter("links.source"),
        href: APP.EXTERNAL.GITHUB,
        icon: <GithubLogoIcon />,
        external: true,
      },
      {
        id: "discord",
        label: tFooter("links.discord"),
        href: APP.EXTERNAL.DISCORD,
        icon: <DiscordLogoIcon />,
        external: true,
      },
    ],
  };

  return {
    featured,
    groups: [
      ...sections,
      family("game", game),
      family("tools", tools),
      project,
    ],
  };
}
