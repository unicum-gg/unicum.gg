"use client";

import { clanModeName } from "@/components/game-name";
import { useLocale } from "@onruntime/translations/react";
import { numberFormat } from "@/lib/format";

import Link from "@/components/link";
import type { MouseEvent } from "react";
import { TabBar, tabItemClass } from "@/components/ui/tab-bar";
import {
  CLAN_MODES,
  CLAN_SECTIONS,
  ClanMode,
  ClanSection,
  clanModeHref,
  clanSectionHref,
} from "./tabs";
import { useTranslation } from "@/hooks/use-translation";

// Returns true for a plain left click (the case we intercept for client-side
// nav). Modifier and middle clicks fall through so the anchor opens a new tab
// natively and stays deep-linkable.
function isPlainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

function NavAnchor({
  href,
  active,
  onActivate,
  children,
}: {
  href: string;
  active: boolean;
  onActivate: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      // A tab bar is a row of whole pages. Nothing in this tree draws a
      // loading boundary, so each one Next prefetched on sight was the
      // destination in full: measured on the tanks index, 1.8 MB of them.
      // See `prefetch` in `@/components/link`.
      prefetch="intent"
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        onActivate();
      }}
      className={tabItemClass(active)}
    >
      {children}
    </Link>
  );
}

// Top row: the profile sections. Clicking the section you're already in is a
// no-op. Each section is its own route, so switching lands on that section's
// default mode rather than carrying the current one over.
export function ClanSectionNav({
  basePath,
  section,
  onSelect,
  tankCount,
  videoCount,
  tournamentCount,
}: {
  basePath: string;
  section: ClanSection;
  onSelect: (section: ClanSection) => void;
  // Distinct battle-having vehicle count, shown as "Tanks (N)" once loaded
  // (mirrors the player page). Undefined until the vehicles aggregation lands.
  tankCount?: number;
  // Published videos this clan is credited on, counted like the section inside
  // the tab: a recording holding six of its battles is one video. Undefined
  // until the fetch lands, and the label is the only thing that waits on it:
  // the tab is offered either way, so nothing appears and then vanishes.
  videoCount?: number;
  // Tournaments the clan has fielded a team in. Rides the overview payload, so
  // unlike the two above it is known on every section from the first render.
  tournamentCount?: number;
}) {
  const { locale } = useLocale();
  // Videos is shown even at zero, unlike the count-gated Tanks tab: an empty
  // video tab is an invitation for a clan's first tactic, not a dead end, and
  // the empty page is noindexed so it never competes as thin content.
  const { t } = useTranslation("components/clans/detail/tabs");

  // A count rides the label only where one is known: Tanks always carries it,
  // Videos and Tournaments only once there is something to count. Most clans
  // have never entered a tournament, so a "(0)" there would be a zero repeated
  // across the site saying nothing.
  function label(id: ClanSection, locale: string): string {
    const name = t(`sections.${id}`);
    const count =
      id === ClanSection.Tanks && tankCount !== undefined
        ? tankCount
        : id === ClanSection.Videos && videoCount
          ? videoCount
          : id === ClanSection.Tournaments && tournamentCount
            ? tournamentCount
            : null;
    return count === null
      ? name
      : t("section-count", {
          section: name,
          count: numberFormat(locale).format(count),
        });
  }

  return (
    <TabBar>
      {CLAN_SECTIONS.filter(
        // Most clans have never entered a tournament, and the tab of one that
        // has not is the same empty line on every such clan. Kept when it is
        // the section being read, so a link to it stays readable, and while
        // the count is unknown, so nothing appears and then vanishes.
        (id) =>
          id !== ClanSection.Tournaments ||
          section === id ||
          tournamentCount === undefined ||
          tournamentCount > 0,
      ).map((id) => (
        <NavAnchor
          key={id}
          href={clanSectionHref(basePath, id)}
          active={section === id}
          onActivate={() => {
            if (section !== id) onSelect(id);
          }}
        >
          {label(id, locale)}
        </NavAnchor>
      ))}
    </TabBar>
  );
}

// Bottom row: the battle-mode sub-tabs, shown only while the Overview section
// is active.
export function ClanModeNav({
  basePath,
  modes,
  mode,
  onSelect,
}: {
  basePath: string;
  /** The modes to offer, in row order (see `availableClanModes`). */
  modes: ClanMode[];
  mode: ClanMode;
  onSelect: (mode: ClanMode) => void;
}) {
  const { t: tGame } = useTranslation("game/vocabulary");

  return (
    <TabBar>
      {CLAN_MODES.filter((m) => modes.includes(m.id)).map((m) => (
        <NavAnchor
          key={m.id}
          href={clanModeHref(basePath, m.id)}
          active={mode === m.id}
          onActivate={() => onSelect(m.id)}
        >
          {clanModeName(m.id, tGame)}
        </NavAnchor>
      ))}
    </TabBar>
  );
}
