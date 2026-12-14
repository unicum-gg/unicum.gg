import {
  DiscordLogoIcon,
  FilmSlateIcon,
  GithubLogoIcon,
  GaugeIcon,
  MapTrifoldIcon,
  PuzzlePieceIcon,
  RankingIcon,
  TrophyIcon,
  UserIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import Link from "@/components/link";
import { CtaCard } from "@/components/cta-card";
import { HomeAskBar } from "@/components/home/ask-bar";
import { FeatureBlock } from "@/components/home/feature-block";
import { FeaturedOn } from "@/components/home/featured-on";
import {
  RatingScale,
  RatingScaleTitle,
} from "@/components/home/rating-scale";
import { TopClansOverallPanel } from "@/components/home/top-clans-overall-panel";
import { LiveSection } from "@/components/home/live-section";
import { LatestReplays } from "@/components/home/latest-replays";
import type { BattlesCatalogPayload } from "@/components/battles/list/catalog";
import { TopPlayers } from "@/components/home/top-players";
import { TopPlayersOverallPanel } from "@/components/home/top-players-overall-panel";
import { CalendarNow } from "@/components/calendar/now";
import { featuredCalendarEntries } from "@/components/calendar/featured";
import {
  TankSpotlight,
  type SpotlightTankRow,
} from "@/components/tanks/spotlight";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelSeparator,
  PanelTitle,
} from "@/components/panel";
import APP from "@/constants/app";
import PAGINATION from "@/constants/pagination";
import ROUTES from "@/constants/routes";
import {
  BattleCatalogSort,
  DEFAULT_RATING_METRIC,
  RatingMetric,
  RegionCapability,
  regionHas,
  type LiveStreamer,
} from "@unicum.gg/shared";
import { HomeWindow } from "@/components/home/ranked-by";
import { getTranslation } from "@/lib/translations.server";
import type {
  TopClansPeriod,
  TopClansSnapshot,
} from "@unicum.gg/core/wargaming/wot/clans/top";
import type {
  TopPlayersPeriod,
  TopPlayersSnapshot,
} from "@unicum.gg/core/wargaming/wot/players/top";
import { buildSafe, optional, unicum } from "@/services/sdk";
import { Region, REGIONS, type ServedRegion } from "@unicum.gg/wargaming";

// The home consumes its own public API through the SDK: one `/top` call per
// (region, period) in the DEFAULT metric, all precomputed leaderboards
// server-side, plus the live-streamers snapshot. Next memoizes identical
// fetches per render.
//
// It used to be one call per (region, metric, period), which is five times as
// many for four boards CSS then hid: thirty leaderboard reads a render to
// publish six, and two thirds of the page's DOM built for nobody. The boards
// fetch another metric themselves when the reader picked one.
async function playersTopByRegions(
  metric: RatingMetric,
  period: `${TopPlayersPeriod}`,
): Promise<Record<Region, TopPlayersSnapshot>> {
  const entries = await Promise.all(
    REGIONS.map(async (region) => {
      // A region that does not serve this section has no board to show. The
      // entry is kept so the record stays total for every consumer indexing it
      // by region, and the request is simply never made.
      const { results, computed_at } = !regionHas(
        region,
        RegionCapability.Players,
      )
        ? { results: [], computed_at: null }
        : await buildSafe(
            () =>
              unicum
                .region(region)
                .players.top({ metric, period, limit: PAGINATION.SIZE.PREVIEW }),
            { results: [], computed_at: null },
          );
      return [
        region,
        {
          results,
          computedAt: computed_at ? new Date(computed_at) : null,
        } as unknown as TopPlayersSnapshot,
      ] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<Region, TopPlayersSnapshot>;
}

/** The newest replays of each server, which the reader's region picks from. */
async function latestReplaysByRegions(
  locale: string,
): Promise<Record<Region, BattlesCatalogPayload | null>> {
  const entries = await Promise.all(
    REGIONS.map(async (region) => {
      const payload = await buildSafe(
        () =>
          unicum
            .region(region)
            .battles.list({ sort: BattleCatalogSort.Recent, limit: LATEST_REPLAYS, language: locale })
            .then((r) => r as unknown as BattlesCatalogPayload),
        null,
      );
      return [region, payload] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<Region, BattlesCatalogPayload | null>;
}

/** How many replays the home page lists. */
const LATEST_REPLAYS = 5;

async function clansTopByRegions(
  metric: RatingMetric,
  period: `${TopClansPeriod}`,
): Promise<Record<Region, TopClansSnapshot>> {
  const entries = await Promise.all(
    REGIONS.map(async (region) => {
      // A region that does not serve this section has no board to show. The
      // entry is kept so the record stays total for every consumer indexing it
      // by region, and the request is simply never made.
      const { results, computed_at } = !regionHas(
        region,
        RegionCapability.Clans,
      )
        ? { results: [], computed_at: null }
        : await buildSafe(
            () =>
              unicum
                .region(region)
                .clans.top({ metric, period, limit: PAGINATION.SIZE.PREVIEW }),
            { results: [], computed_at: null },
          );
      return [
        region,
        {
          results,
          computedAt: computed_at ? new Date(computed_at) : null,
        } as unknown as TopClansSnapshot,
      ] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<Region, TopClansSnapshot>;
}

/**
 * "What you'll find here": one cell per part of the site. The icons are the
 * ones the sidebar gives the same sections.
 */
const FEATURES: { id: string; icon: ReactNode }[] = [
  { id: "replays", icon: <FilmSlateIcon /> },
  { id: "players", icon: <UserIcon /> },
  { id: "clans", icon: <UsersThreeIcon /> },
  { id: "tanks", icon: <GaugeIcon /> },
  { id: "maps", icon: <MapTrifoldIcon /> },
  { id: "leaderboards", icon: <TrophyIcon /> },
  { id: "tournaments", icon: <RankingIcon /> },
  { id: "tools", icon: <PuzzlePieceIcon /> },
];

export async function HomePage({
  regionOverride,
  locale,
}: {
  regionOverride?: ServedRegion;
  locale: string;
}) {
  const { t } = await getTranslation("components/home/home-page", locale);
  // The four "Ranked by ..." lines still live in ONE namespace, for the reason
  // they always did: siblings that must read alike have to be written together,
  // or the model gives French an article in one and not the next. It is read in
  // the boards rather than here now, because the metric a line names is decided
  // there (see `TopPlayers`).
  const metric = DEFAULT_RATING_METRIC;
  const spotlightRegion = regionOverride ?? Region.EU;
  const linkRegion = regionOverride ?? REGIONS[0];
  const showBattles = regionHas(linkRegion, RegionCapability.Battles);
  const [
    topClansOverall,
    topClansMonth,
    topPlayersDay,
    topPlayersWeek,
    topPlayersOverall,
    topPlayersMonth,
    liveStreamers,
    spotlight,
    latestReplays,
    calendar,
  ] = await Promise.all([
    // The default metric only. PR and WTR have no value over a window (see
    // `RatingMetric`), so a recent board ranks the accounts active inside it by
    // their current figure, and says so.
    clansTopByRegions(metric, "overall"),
    clansTopByRegions(metric, "30d"),
    playersTopByRegions(metric, "24h"),
    playersTopByRegions(metric, "7d"),
    playersTopByRegions(metric, "overall"),
    playersTopByRegions(metric, "30d"),
    optional(() => unicum.streamers.list(), { results: [] }).then(
      (r) => r.results as unknown as LiveStreamer[],
    ),
    // Wargaming releases a vehicle on every server at once, so one region's
    // answer is every region's; only the links it draws are regional.
    optional(
      () =>
        unicum
          .region(spotlightRegion)
          .tanks.spotlight()
          .then((r) => r.tanks as unknown as SpotlightTankRow[]),
      [] as SpotlightTankRow[],
    ),
    latestReplaysByRegions(locale),
    // The region being read, EU on the region-less home: unlike a vehicle, an
    // event is dated per server (an update reaches NA a day before EU).
    optional(() => unicum.region(spotlightRegion).calendar(), {
      region: spotlightRegion,
      recordedSince: null,
      entries: [],
    }),
  ]);
  const renderedAt = new Date();
  const happening = featuredCalendarEntries(calendar.entries, renderedAt, 4);

  return (
    <div className="mx-auto w-full max-w-7xl">
      {/* Live streamers rail when players are streaming (and the visitor hasn't
          hidden it), otherwise the video hero. The toggle + preference live in
          the client `LiveSection`. */}
      <LiveSection streamers={liveStreamers} />

      <PanelSeparator />

      <div className="grid lg:grid-cols-3 *:min-w-0">
        <Panel className="flex flex-col lg:border-r-0">
          <PanelHeader>
            <PanelTitle>{t("top-players.day.title")}</PanelTitle>
          </PanelHeader>
          <PanelContent className="flex-1 p-0">
            <TopPlayers
              initial={topPlayersDay}
              initialMetric={metric}
              period={HomeWindow.Day}
              regionOverride={regionOverride}
            />
          </PanelContent>
        </Panel>

        <Panel
          className="flex flex-col lg:border-r-0"
          screenLines={false}
        >
          <PanelHeader screenLines={false}>
            <PanelTitle>{t("top-players.week.title")}</PanelTitle>
          </PanelHeader>
          <PanelContent className="flex-1 p-0">
            <TopPlayers
              initial={topPlayersWeek}
              initialMetric={metric}
              period={HomeWindow.Week}
              regionOverride={regionOverride}
            />
          </PanelContent>
        </Panel>

        <TopPlayersOverallPanel
          overall={topPlayersOverall}
          month={topPlayersMonth}
          initialMetric={metric}
          regionOverride={regionOverride}
        />
      </div>

      <PanelSeparator />

      {/* Under the player boards: the assistant answers what they only list. */}
      <HomeAskBar />

      <PanelSeparator />

      <div className="grid lg:grid-cols-2 *:min-w-0">
        <TopClansOverallPanel
          overall={topClansOverall}
          month={topClansMonth}
          initialMetric={metric}
          regionOverride={regionOverride}
        />

        <Panel className="flex flex-col lg:border-l-0" screenLines={false}>
          <PanelHeader screenLines={false}>
            <PanelTitle>
            <RatingScaleTitle />
          </PanelTitle>
          </PanelHeader>
          <PanelContent className="flex-1 p-0">
            <RatingScale />
          </PanelContent>
        </Panel>
      </div>

      {/* Under the leaderboards too, and above the vehicles: what is on in
          the game this week is what a returning reader has not seen yet.
          Draws nothing on a week with nothing to show, separator included. */}
      {happening.length > 0 ? (
        <>
          <PanelSeparator />
          <CalendarNow region={spotlightRegion} entries={happening} renderedAt={renderedAt} />
        </>
      ) : null}

      {/* Under the leaderboards, which are what the page is for. Draws nothing
          when there is nothing new, separator included. */}
      {spotlight.length > 0 ? (
        <>
          <PanelSeparator />
          {/* One row here, the catalogue's two rows on /tanks: the home page
              only says something arrived, and points the way there. */}
          <TankSpotlight
            region={spotlightRegion}
            tanks={spotlight.slice(0, 4)}
            moreHref={ROUTES.TANKS(spotlightRegion)}
          />
        </>
      ) : null}

      {/* Both of these are the mod's output, so they are dropped whole on a
          realm nobody runs it on: the panel would be an empty table and the
          call to action a button onto a section that answers 404 there. The
          Discord card beside it is not regional and stays. */}
      {showBattles ? (
        <>
          <PanelSeparator />
          <LatestReplays
            initial={latestReplays}
            regionOverride={regionOverride}
          />
        </>
      ) : null}

      <PanelSeparator />

      {/* The two calls to action side by side rather than stacked: the same
          card twice in a column read as one block said twice. Alone, the
          survivor is the whole row rather than one of two columns, or the
          other half is served as hatched ground with nothing in it. */}
      <div
        className={
          showBattles ? "grid lg:grid-cols-2 *:min-w-0" : "grid *:min-w-0"
        }
      >
        {showBattles ? (
        <Panel className="flex flex-col lg:border-r-0">
          <PanelHeader>
            <PanelTitle>{t("replays.title")}</PanelTitle>
          </PanelHeader>
          <PanelContent className="flex-1">
            <CtaCard
              className="grid h-full content-center"
              heading={t("replays.heading")}
              description={t("replays.description")}
            >
              <Link
                href={ROUTES.BATTLES(linkRegion)}
                className={buttonVariants({ variant: "primary" })}
              >
                <FilmSlateIcon weight="fill" className="mr-2 size-4" />
                {t("replays.browse")}
              </Link>
              <Link href={ROUTES.MODS} className={buttonVariants({ variant: "outline" })}>
                <PuzzlePieceIcon weight="fill" className="mr-2 size-4" />
                {t("replays.mod")}
              </Link>
            </CtaCard>
          </PanelContent>
        </Panel>
        ) : null}

        {/* The rules are the neighbour's when there is one: `screen-line-*`
            paints 200vw from -100vw, so the Replays panel's already cross the
            whole screen and a second copy would double them. Alone, nobody
            else draws them, and the panel sat on the page with no top or
            bottom rule at all. */}
        <Panel className="flex flex-col" screenLines={!showBattles}>
          <PanelHeader screenLines={!showBattles}>
            <PanelTitle>{t("community.title")}</PanelTitle>
          </PanelHeader>
          <PanelContent className="flex-1">
            <CtaCard
              className="grid h-full content-center"
              heading={t("community.heading")}
              description={t("community.description")}
            >
              <Link
                href={APP.EXTERNAL.DISCORD}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "primary" })}
              >
                <DiscordLogoIcon weight="fill" className="mr-2 size-4" />
                {t("community.discord")}
              </Link>
              <Link
                href={APP.EXTERNAL.GITHUB}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
              >
                <GithubLogoIcon weight="fill" className="mr-2 size-4" />
                {t("community.github")}
              </Link>
            </CtaCard>
          </PanelContent>
        </Panel>
      </div>

      <PanelSeparator />

      <Panel>
        <PanelHeader>
          <PanelTitle>{t("features.title")}</PanelTitle>
        </PanelHeader>

        {/* Cells ruled like the site's tables, on the panel's own ground. The
            last column's and last row's rules sit a pixel past the clip. */}
        <div className="overflow-hidden">
          <div className="-mr-px -mb-px grid sm:grid-cols-2 xl:grid-cols-4">
            {FEATURES.map(({ id, icon }) => (
              <FeatureBlock
                key={id}
                icon={icon}
                title={t(`features.${id}.title`)}
                description={t(`features.${id}.description`)}
              />
            ))}
          </div>
        </div>
      </Panel>

      <PanelSeparator />

      <FeaturedOn title={t("featured-on")} locale={locale} />

    </div>
  );
}

