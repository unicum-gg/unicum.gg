"use client";

import { useRouter } from "@/hooks/use-router";
import { useEffect, useMemo } from "react";
import useSWR from "swr";
import { ExpandableDescription } from "@/components/clans/detail/description";
import {
  ClanModeNav,
  ClanSectionNav,
} from "@/components/clans/detail/tabs-nav";
import {
  ClanMode,
  ClanSection,
  clanModeHref,
  clanSectionHref,
} from "@/components/clans/detail/tabs";
import { ClanTanksTab } from "@/components/clans/detail/tanks";
import { ClanBoostConsole } from "@/components/clans/detail/boost-console";
import { ClanTournamentsTab } from "@/components/clans/detail/tournaments";
import type { ClanTournamentRecord } from "@/components/clans/detail/tournaments/row";
import { ClanVideosTab } from "@/components/clans/detail/videos";
import type { TankVideoCardData } from "@/components/tanks/detail/videos/card";
import { RandomBattlesTab } from "@/components/clans/detail/overview";
import { StrongholdTab } from "@/components/clans/detail/overview/stronghold";
import {
  ClanManeuversTab,
  type ClanManeuversData,
} from "@/components/clans/detail/overview/maneuvers";
import {
  ClanOnslaughtTab,
  type ClanOnslaughtData,
} from "@/components/clans/detail/overview/onslaught";
import { ClanWarsTab } from "@/components/clans/detail/overview/clan-wars";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelSeparator,
} from "@/components/panel";
import { unicum } from "@/services/sdk";
import type { ClanRecentEvent } from "@unicum.gg/wargaming";
import {
  clanVehicleRows,
  type ClanMemberStats,
  type ClanVehicleColumns,
  type ClanGlobalMapView,
  type ClanStrongholdView,
} from "@unicum.gg/shared";
import type { PreviousClanRow } from "@/services/clans/previous-clans";
import type { Region } from "@unicum.gg/wargaming";

// The SSR seed: exactly what the per-section endpoints return, fetched by the
// page through the SDK (stronghold/clan-wars arrive as ready-made views).
export type ClanTabsInitialData = {
  members: ClanMemberStats[];
  previousClans: PreviousClanRow[];
  events: ClanRecentEvent[];
  stronghold: ClanStrongholdView;
  clanWars: ClanGlobalMapView;
};

export type ClanTabsViewProps = {
  region: Region;
  tag: string;
  /** The clan's URL segment, which is `TAG-<id>` for a clan that has ended.
   * Fetching and cache keys use this; `tag` above is what the tabs DISPLAY, and
   * the two differ on an archive. */
  address: string;
  clanId: number;
  // Materialized distinct-vehicle count from the overview, so "Tanks (N)" shows
  // before the (heavy) vehicles aggregation loads. Null until first computed.
  vehiclesCount: number | null;
  // Tournaments the clan has entered, from the overview payload. The record
  // itself only loads when the reader opens the tab, so the label reads this
  // instead: a count that is right on every section.
  tournamentCount: number;
  /** The modes the mode row offers: those the clan has played, plus the one
   * being read. */
  modes: ClanMode[];
  // The clan's custom color, used to tint the `[TAG]` brackets in panel titles.
  color: string;
  basePath: string;
  activeSection: ClanSection;
  activeMode: ClanMode;
  descriptionHtml: string | null;
  // Freshness-sensitive clan detail, seeded from the SSR render and kept live
  // by SWR (see the LiveSync wiring below).
  initialData: ClanTabsInitialData;
  // Present only when Tanks is the section the server rendered, so its content
  // is in the initial HTML (SEO for `?section=tanks`); null otherwise, so the
  // section fetches on demand when first opened.
  initialVehicles: ClanVehicleColumns | null;
  /** The tournaments read, when the server rendered this section. Null when it
   * rendered another one, which is when the browser fetches on demand. */
  initialTournaments: ClanTournamentRecord | null;
  /** The Maneuvers record, when the server rendered that mode. Null on every
   * other view, where the browser fetches it when the mode is opened. */
  initialManeuvers: ClanManeuversData | null;
  /** The Onslaught record, on the same terms. */
  initialOnslaught: ClanOnslaughtData | null;
  initialVideos: TankVideoCardData[];
  // Bumped by the parent (ClanProfile) on each LiveSync tick; watched below to
  // refetch every section. The single LiveSync subscription lives in the parent
  // so the header stays in sync too.
  liveVersion: number;
};

export function ClanTabsView({
  region,
  tag,
  address,
  clanId,
  vehiclesCount,
  tournamentCount,
  modes,
  color,
  basePath,
  activeSection,
  activeMode,
  descriptionHtml,
  initialData,
  initialVehicles,
  initialTournaments,
  initialManeuvers,
  initialOnslaught,
  initialVideos,
  liveVersion,
}: ClanTabsViewProps) {
  // Each reachable (section, mode) pair is a route of its own, so both come from
  // the server and change through a real navigation. That is what keeps the
  // metadata (title, description, canonical) in step with what is on screen; a
  // `pushState` would leave Next unaware and freeze them on the view the page
  // was loaded with.
  const section = activeSection;
  const mode = activeMode;
  const router = useRouter();

  function selectSection(next: ClanSection) {
    router.push(clanSectionHref(basePath, next));
  }
  function selectMode(next: ClanMode) {
    router.push(clanModeHref(basePath, next));
  }

  // Section content is fetched on demand through the SDK (`@/services/sdk`),
  // which hits our own API and revives dates. SWR keys stay the endpoint URLs
  // (stable cache identities); the `as unknown as` casts restore the rich
  // domain types the tables expect (the API schemas are intentionally loose).
  const clanApi = unicum.region(region).clans(address);

  // Only the Tanks section needs an on-demand fetch. The key is the request's
  // own `.url()`, and only runs when Tanks is active (null key = no request).
  const seededVehicles = initialVehicles != null;
  const { data: vehicleColumns } = useSWR(
    section === ClanSection.Tanks ? clanApi.vehicles().url() : null,
    () =>
      clanApi
        .vehicles()
        .then((r) => r.vehicles as unknown as ClanVehicleColumns),
    {
      fallbackData: initialVehicles ?? undefined,
      // When the server already rendered Tanks (`initialVehicles` seeds the
      // cache), skip the on-mount revalidation so the heavy aggregation isn't
      // re-run for nothing. When it wasn't seeded, keep the default so opening
      // the section from another one actually fetches.
      revalidateOnMount: !seededVehicles,
    },
  );

  // One array per field on the wire, which is what keeps a 974-vehicle clan to
  // a third of its former weight both here and in the prerendered page this tab
  // is sometimes seeded from. Expanded once, where it lands: the table below
  // reads the rows it always did. See `clanVehicleColumns`.
  const vehicles = useMemo(
    () => (vehicleColumns ? clanVehicleRows(vehicleColumns) : undefined),
    [vehicleColumns],
  );

  // Seeded by the server render when this is the section being rendered, the
  // same deal Tanks gets: the rows are then in the HTML, so the tab paints
  // filled on the first frame instead of flashing a skeleton, and the `.md`
  // twin and crawlers see the table rather than a placeholder. Fetched on
  // demand only when the reader switches to it from another section, which is
  // why the request exists at all: most clans have never entered a tournament,
  // and the read joins across the whole archive.
  const onTournaments = section === ClanSection.Tournaments;
  const seededTournaments = initialTournaments != null;
  const { data: clanTournaments } = useSWR(
    onTournaments ? clanApi.tournaments().url() : null,
    () =>
      clanApi.tournaments().then((r) => r as unknown as ClanTournamentRecord),
    {
      fallbackData: initialTournaments ?? undefined,
      revalidateOnMount: !seededTournaments,
    },
  );

  const { data: videos } = useSWR(
    `clan-videos:${region}:${address}`,
    () =>
      clanApi.videos().then((r) => r.videos as unknown as TankVideoCardData[]),
    { fallbackData: initialVideos },
  );

  // The section content (members, activity, snapshots) lives behind SWR so a
  // LiveSync tick refetches just this JSON and re-renders client-side, instead
  // of `router.refresh()` re-rendering the whole route on the server.
  // `initialData` seeds it from the SSR render, so there's no fetch on load;
  // only `mutateData()` (below) triggers a refetch.
  const { data: membersData, mutate: mutateMembers } = useSWR(
    clanApi.members().url(),
    () =>
      clanApi.members().then((r) => r.members as unknown as ClanMemberStats[]),
    { fallbackData: initialData.members, revalidateOnMount: false },
  );
  const { data: previousClansData, mutate: mutatePrevious } = useSWR(
    clanApi.previousClans().url(),
    () =>
      clanApi
        .previousClans()
        .then((r) => r.previousClans as unknown as PreviousClanRow[]),
    { fallbackData: initialData.previousClans, revalidateOnMount: false },
  );
  const { data: eventsData, mutate: mutateActivity } = useSWR(
    clanApi.activity().url(),
    () =>
      clanApi.activity().then((r) => r.events as unknown as ClanRecentEvent[]),
    { fallbackData: initialData.events, revalidateOnMount: false },
  );
  const members = membersData ?? initialData.members;
  const previousClans = previousClansData ?? initialData.previousClans;
  const events = eventsData ?? initialData.events;
  // Stronghold / Clan Wars: the SSR seed is already the table-ready view
  // (latest + period diffs) served by the sub-endpoints; LiveSync refetches
  // the same endpoints.
  const strongholdSeed = initialData.stronghold;
  const clanWarsSeed = initialData.clanWars;
  const { data: strongholdData, mutate: mutateStronghold } = useSWR(
    clanApi.stronghold().url(),
    () => clanApi.stronghold().then((r) => r as unknown as ClanStrongholdView),
    { fallbackData: strongholdSeed, revalidateOnMount: false },
  );
  const { data: clanWarsData, mutate: mutateClanWars } = useSWR(
    clanApi.clanWars().url(),
    () => clanApi.clanWars().then((r) => r as unknown as ClanGlobalMapView),
    { fallbackData: clanWarsSeed, revalidateOnMount: false },
  );
  // Fetched when the mode is opened: most clans hold no place on the event's
  // board, so the rest of the page never pays for it.
  const { data: maneuvers } = useSWR(
    mode === ClanMode.Maneuvers ? clanApi.maneuvers().url() : null,
    () => clanApi.maneuvers().then((r) => r as unknown as ClanManeuversData),
    {
      fallbackData: initialManeuvers ?? undefined,
      // Always: the clan page is held by ISR for half an hour, while the board
      // moves every five minutes during an evening. The seed is in the HTML
      // for a crawler, and the reader gets the current figures right after.
      revalidateOnMount: true,
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );
  const stronghold = strongholdData ?? strongholdSeed;
  const clanWars = clanWarsData ?? clanWarsSeed;

  // A LiveSync tick in the parent bumps `liveVersion`; refetch every section's
  // JSON so the tables re-render client-side (skip the initial 0, whose data is
  // the fresh SSR seed).
  useEffect(() => {
    if (liveVersion === 0) return;
    void mutateMembers();
    void mutatePrevious();
    void mutateActivity();
    void mutateStronghold();
    void mutateClanWars();
  }, [
    liveVersion,
    mutateMembers,
    mutatePrevious,
    mutateActivity,
    mutateStronghold,
    mutateClanWars,
  ]);

  // The Manage tab is visible to everyone (visitors see a teaser inviting them
  // to log in); the console component itself gates the real controls to
  // officers of this clan, so no officer check is needed here.
  const onTanks = section === ClanSection.Tanks;
  const onManage = section === ClanSection.Manage;
  const onVideos = section === ClanSection.Videos;
  // Live length once the tanks aggregation has loaded, otherwise the
  // materialized count from the overview (so "(N)" shows without opening Tanks).
  const tankCount = vehicles?.length ?? vehiclesCount ?? undefined;

  return (
    <>
      <Panel>
        <PanelHeader className="px-0! py-0!" screenLines={false}>
          <ClanSectionNav
            basePath={basePath}
            section={section}
            onSelect={selectSection}
            tankCount={tankCount}
            videoCount={videos && new Set(videos.map((v) => v.videoId)).size}
            tournamentCount={tournamentCount}
          />
        </PanelHeader>
      </Panel>

      {/* The clan's own blurb (recruitment rules, voice server, palmares) is
          what Overview is about, so it sits between the section row and the mode
          row. The other sections are their own subject: it would push the
          vehicle table down on Tanks, and Manage is a tool, not clan content. */}
      {descriptionHtml && section === ClanSection.Overview && (
        <>
          <PanelSeparator />
          <Panel>
            <PanelContent>
              <ExpandableDescription html={descriptionHtml} />
            </PanelContent>
          </Panel>
        </>
      )}

      {/* The mode row is a sibling section under Overview, so it gets the same
          diagonal separator as the content sections below it. */}
      {/* Random Battles alone is the overview itself, so a clan that has
          played nothing else gets no mode row at all: one tab is a bar with
          nowhere to go. */}
      {section === ClanSection.Overview && modes.length > 1 && (
        <>
          <PanelSeparator />
          <Panel>
            <PanelHeader className="px-0! py-0!" screenLines={false}>
              <ClanModeNav
                basePath={basePath}
                modes={modes}
                mode={mode}
                onSelect={selectMode}
              />
            </PanelHeader>
          </Panel>
        </>
      )}

      {onManage ? (
        <ClanBoostConsole region={region} tag={tag} clanId={clanId} />
      ) : onTournaments ? (
        <ClanTournamentsTab region={region} tag={tag} data={clanTournaments} />
      ) : onVideos ? (
        <ClanVideosTab
          region={region}
          tag={tag}
          color={color}
          clanId={clanId}
          videos={videos}
        />
      ) : onTanks ? (
        <ClanTanksTab tag={tag} color={color} vehicles={vehicles} />
      ) : mode === ClanMode.RandomBattles ? (
        <RandomBattlesTab
          region={region}
          tag={tag}
          color={color}
          members={members}
          previousClans={previousClans}
          events={events}
        />
      ) : mode === ClanMode.Stronghold ? (
        <StrongholdTab
          region={region}
          tag={tag}
          color={color}
          stronghold={stronghold}
        />
      ) : mode === ClanMode.Onslaught ? (
        <ClanOnslaughtTab
          region={region}
          tag={tag}
          address={address}
          color={color}
          basePath={basePath}
          initial={initialOnslaught}
        />
      ) : mode === ClanMode.Maneuvers ? (
        <ClanManeuversTab
          region={region}
          tag={tag}
          color={color}
          data={maneuvers ?? null}
        />
      ) : (
        <ClanWarsTab region={region} tag={tag} color={color} clanWars={clanWars} />
      )}
    </>
  );
}
