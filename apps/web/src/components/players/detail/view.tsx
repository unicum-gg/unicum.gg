"use client";

import { useCallback, useEffect, useState } from "react";
import useSWR from "swr";
import { useSession } from "@/lib/auth-client";
import { wgIdentityFromEmail } from "@/lib/wg-session";
import { LiveSync } from "@/components/live-sync";
import { Panel, PanelContent, PanelSeparator } from "@/components/panel";
import { PlayerHeader } from "@/components/players/detail/header";
import { SupportNudge } from "@/components/players/detail/support-nudge";
import { SupporterBadgeState } from "@/components/entity/badges/supporter-badge";
import { PlayerMode, PlayerSection } from "@/components/players/detail/tabs";
import { PlayerTabsView } from "@/components/players/detail/tabs-view";
import { DiscordOffer, type DiscordOfferFigures } from "@/components/discord/offer";
import { DiscordOfferKind } from "@/components/discord/offer-kind";
import type { PlayerTournamentRecord } from "@/components/players/detail/tournaments/row";
import type { PlayerOnslaughtData } from "@/components/players/detail/onslaught";
import type { PlayerManeuversData } from "@/components/players/detail/maneuvers";
import type { PlayerSkirmishData } from "@/components/players/detail/overview/skirmish-tiers";
import type { PlayerBattlesPayload } from "@/components/players/detail/overview/battles";
import type { PlayerBattleEncounters } from "@unicum.gg/core/battles/met";
import type { PlayerModeEconomy } from "@unicum.gg/shared";
import { useCookie } from "@/hooks/use-cookie";
import STORAGE from "@/constants/storage";
import { unicum } from "@/services/sdk";
import {
  DEFAULT_RATING_METRIC,
  RATING_METRIC_LABEL,
  wnRatingMetric,
  isRatingMetric,
  type PlayerAchievements,
  type PlayerDetailData,
  type PlayerSession,
  type PlayerTankRecord,
  type PlayerTanksColumnsPayload,
  inferPlayerLanguages,
} from "@unicum.gg/shared";
import type { LiveUpdate } from "@unicum.gg/sdk";
import type { Region } from "@unicum.gg/wargaming";

/**
 * Client shell owning the player's live data: one SWR entry (seeded from the
 * SSR render) plus one LiveSync subscription. A live tick refetches this JSON
 * and re-renders both the header and the tabs from the same `detail`, so the
 * "Updated X ago" timestamp and refresh beacon stay in sync with the content
 * (they used to be a static server prop while only the tabs went live).
 */
export function PlayerProfile({
  region,
  nickname,
  basePath,
  activeSection,
  activeMode,
  initialData,
  initialTanks,
  tankDetail,
  tankLoadout,
  initialSessions,
  initialAchievements,
  initialTournaments,
  initialOnslaught,
  initialManeuvers,
  initialSkirmish,
  initialBattles,
  initialEncounters,
  initialEconomy,
}: {
  region: Region;
  nickname: string;
  basePath: string;
  activeSection: PlayerSection;
  activeMode: PlayerMode;
  // Server-rendered detail, seeded so the profile paints instantly from the
  // CF-cached HTML; SWR then revalidates it on mount to refresh the (possibly
  // day-old) cached stats, and again on every LiveSync tick.
  initialData: PlayerDetailData;
  // Present only when Tanks is the section the server rendered (so its rows are
  // in the initial HTML); null otherwise, so the tabs view fetches on demand.
  initialTanks: PlayerTanksColumnsPayload | null;
  /** The vehicle record the URL names, rendered beside the tank table. */
  tankDetail: PlayerTankRecord | null;
  /** The loadout panel for the open vehicle, rendered on the SERVER and
   * passed down: it names equipment and crew perks out of catalogues that
   * never cross the wire (`SERVER_ONLY_NAMESPACES`), so it cannot be built
   * inside this client tree. Null when we hold no loadout for the pair. */
  tankLoadout?: React.ReactNode;
  /** Daily sessions, present only when Sessions is the section the server
   * rendered; null otherwise, so the tab fetches on demand. */
  initialSessions: PlayerSession[] | null;
  // Present only when Achievements is the section the server rendered, same
  // deal as `initialTanks`.
  initialAchievements: PlayerAchievements | null;
  /** Same deal again for the tournament record. */
  initialTournaments: PlayerTournamentRecord | null;
  /** Onslaught record, server-rendered on a direct `/onslaught` landing. */
  initialOnslaught: PlayerOnslaughtData | null;
  /** Maneuvers record, server-rendered on a direct `/maneuvers` landing. */
  initialManeuvers: PlayerManeuversData | null;
  /** Skirmishes by tier, server-rendered on a direct `/skirmish` landing. */
  initialSkirmish: PlayerSkirmishData | null;
  /** Battles shared through the mod, server-rendered under Overview. */
  initialBattles: PlayerBattlesPayload | null;
  /** Who the player meets in those battles, server-rendered on the Battles tab. */
  initialEncounters: PlayerBattleEncounters | null;
  /** What each mode paid the player, server-rendered on the Battles tab. */
  initialEconomy: PlayerModeEconomy | null;
}) {
  // The active metric is client state (the cookie), not a server prop: the page
  // is statically cached and metric-agnostic (the payload carries all three
  // metrics), so switching metric never refetches.
  const [storedMetric] = useCookie(STORAGE.COOKIES.RATING, DEFAULT_RATING_METRIC);
  const metric = isRatingMetric(storedMetric)
    ? storedMetric
    : DEFAULT_RATING_METRIC;
  const metricLabel = RATING_METRIC_LABEL[metric];
  // "Last battle N ago" reference time, taken client-side (the page can't call
  // Date.now() without opting out of static generation).
  const [nowMs] = useState(() => Date.now());

  // The payload is the same for every metric, so a single SWR entry keyed on the
  // request URL. `revalidateOnMount` is OFF: firing a fresh `/api/detail` on
  // every page view turned every cached navigation into a server request, and
  // at EU peak that flood of detail queries contended the DB into the ground
  // (each detail touches the big snapshot tables). Under the 24h page cache the
  // seeded HTML can lag, but LiveSync still hot-swaps live ticks, so the visible
  // stats stay current without the per-view refetch. (Freshness under long cache
  // wants on-demand revalidation on snapshot change, not a client refetch storm.)
  const detailReq = () => unicum.region(region).players(nickname).detail();
  const { data: liveData, mutate: mutateData } = useSWR(
    detailReq().url(),
    () => detailReq().then((r) => r as unknown as PlayerDetailData),
    { fallbackData: initialData, revalidateOnMount: false },
  );
  const detail = liveData ?? initialData;

  // Whether the signed-in user is viewing their own profile: unlocks the muted
  // supporter badge (a nudge, or a "hidden because anonymous" hint) even when
  // they display none publicly.
  const { data: session } = useSession();
  const wg = wgIdentityFromEmail(session?.user?.email);
  const accountId = detail.player.accountId;
  const isOwnProfile =
    !!wg && wg.region === region && wg.accountId === accountId;

  // The owner's private support status (public `detail.isSupporter` is false for
  // anonymous supporters, so it cannot tell "anonymous" from "not a supporter").
  const [me, setMe] = useState<{
    enabled: boolean;
    isSupporter: boolean;
    anonymous: boolean;
    contributedCents: number;
    discordLinked: boolean;
  } | null>(null);
  useEffect(() => {
    if (!isOwnProfile) return;
    let alive = true;
    fetch("/api/support/me")
      .then((r) => r.json())
      .then((d: NonNullable<typeof me>) => alive && setMe(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [isOwnProfile]);

  const supporterBadge: SupporterBadgeState | null = detail.isSupporter
    ? SupporterBadgeState.Active
    : isOwnProfile
      ? me?.isSupporter && me.anonymous
        ? SupporterBadgeState.HiddenAnonymous
        : SupporterBadgeState.Invite
      : null;

  // Memoized so LiveSync only re-subscribes when the target player changes.
  const liveSubscribe = useCallback(
    (onUpdate: (event: LiveUpdate) => void) =>
      unicum.region(region).players(nickname).live(onUpdate),
    [region, nickname],
  );

  // The preview's `/player` reply, from the figures this page already shows,
  // in the rating the reader picked (its WN fallback for PR and WTR, which
  // have no 30-day figure).
  const ratingMetric = wnRatingMetric(metric);
  const d30 = detail.periods.d30;
  const offerFigures: DiscordOfferFigures = {
    ratingLabel: RATING_METRIC_LABEL[ratingMetric],
    total: {
      battles: detail.current.battles,
      winRate: detail.current.battles ? detail.current.wins / detail.current.battles : null,
      rating: detail.derived[ratingMetric].total,
    },
    d30:
      d30 && d30.battles > 0
        ? {
            battles: d30.battles,
            winRate: d30.wins / d30.battles,
            rating: detail.derived[ratingMetric].d30,
          }
        : null,
  };

  return (
    <>
      <LiveSync
        subscribe={liveSubscribe}
        onUpdate={() => void mutateData()}
        subject={nickname}
      />
      <Panel>
        <PanelContent className="p-0">
          <PlayerHeader
            region={region}
            accountId={detail.player.accountId}
            nickname={nickname}
            createdAt={detail.player.createdAt}
            lastBattleAt={detail.player.lastBattleAt}
            logoutAt={detail.player.logoutAt}
            updatedAt={detail.player.updatedAt}
            currentStint={detail.clanHistory.currentStint}
            inferredLanguages={inferPlayerLanguages(detail.clanHistory, nowMs)}
            spokenLanguages={detail.spokenLanguages ?? []}
            supporterBadge={supporterBadge}
            verified={detail.isVerified}
            tournamentWins={detail.tournamentWins}
            tournamentFeaturedWins={detail.tournamentFeaturedWins}
            tournamentBestTitle={detail.tournamentBestTitle}
            onslaughtBestTier={detail.onslaughtBestTier}
            onslaughtBestRank={detail.onslaughtBestRank}
            onslaughtSeasons={detail.onslaughtSeasons}
            twitchLogin={detail.twitchLogin}
            isBooster={detail.isBooster ?? false}
          />
        </PanelContent>
      </Panel>
      {isOwnProfile && me?.enabled && !me.isSupporter && (
        <SupportNudge contributedCents={me.contributedCents} />
      )}
      <PanelSeparator />
      <PlayerTabsView
        region={region}
        basePath={basePath}
        nickname={nickname}
        activeSection={activeSection}
        activeMode={activeMode}
        metric={metric}
        metricLabel={metricLabel}
        nowMs={nowMs}
        detail={detail}
        initialTanks={initialTanks}
        tankDetail={tankDetail}
        tankLoadout={tankLoadout}
        initialSessions={initialSessions}
        initialAchievements={initialAchievements}
        initialTournaments={initialTournaments}
        initialOnslaught={initialOnslaught}
        initialManeuvers={initialManeuvers}
        initialSkirmish={initialSkirmish}
        initialBattles={initialBattles}
        initialEncounters={initialEncounters}
        isOwnProfile={isOwnProfile}
        initialEconomy={initialEconomy}
      />
      {!(isOwnProfile && me?.discordLinked !== false) && (
        <>
          <PanelSeparator />
          <Panel>
            <DiscordOffer
              kind={isOwnProfile ? DiscordOfferKind.OwnProfile : DiscordOfferKind.Player}
              name={nickname}
              region={region}
              figures={offerFigures}
            />
          </Panel>
        </>
      )}
    </>
  );
}
