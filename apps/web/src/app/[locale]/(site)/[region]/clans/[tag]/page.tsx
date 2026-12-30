import { numberFormat } from "@/lib/format";
import type { Metadata } from "next";
import type { TranslateFunction } from "@onruntime/translations";
import { cn } from "@/lib/utils";
import {
  clanAddress,
  type ClanGlobalMapView,
  type ClanStrongholdView,
} from "@unicum.gg/shared";
import { redirectLocalized } from "@/lib/redirect";

import { notFound } from "next/navigation";
import { ClanProfile } from "@/components/clans/detail/view";
import {
  availableClanModes,
  ClanMode,
  type ClanModeSignals,
  ClanSection,
  type ClanView,
  clanViewHref,
  DEFAULT_CLAN_VIEW,
  hasPlayedClanMode,
} from "@/components/clans/detail/tabs";
import type { ClanTabsInitialData } from "@/components/clans/detail/tabs-view";
import { JsonLd } from "@/components/json-ld";
import APP from "@/constants/app";
import type { TankVideoCardData } from "@/components/tanks/detail/videos/card";
import type { ClanManeuversData } from "@/components/clans/detail/overview/maneuvers";
import type { ClanOnslaughtData } from "@/components/clans/detail/overview/onslaught";
import type { ClanTournamentRecord } from "@/components/clans/detail/tournaments/row";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { getTranslation } from "@/lib/translations.server";
import { breadcrumbSchema, clanSchema } from "@/lib/schema-org";
import { unicum } from "@/services/sdk";
import { UnicumError } from "@unicum.gg/sdk";
import type {
  ClanRankBadge as ClanRankBadgeData,
  ClanRatings,
  ClanVehicleColumns,
} from "@unicum.gg/shared";
import type { ClanFullInfo } from "@unicum.gg/core/wargaming/wot/clans/info";
import type { ClanNameHistoryEntry } from "@unicum.gg/core/clans/name-history";
import { isRegion, type Region } from "@unicum.gg/wargaming";
import { measuredRender } from "@/services/perf";
import { withDictionaries } from "@/components/dictionaries";
import { isStillLoading, throwStillLoading } from "@/lib/still-loading";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

// The page consumes its own public API through the SDK: the overview (profile +
// aggregate ratings) plus the per-section endpoints the client refetches on
// LiveSync. Identical calls are executed once per render pass (the loopback's
// own `cache()`, see `services/sdk/loopback`), so generateMetadata and the page
// body share the overview request. The overview
// endpoint owns the cold-cache path (resolve tag on WG + fetch live).
async function loadOverview(region: Region, tag: string) {
  try {
    const {
      clan,
      ratings,
      nameHistory,
      vehiclesCount,
      badges,
      tournamentWins,
      tournamentFeaturedWins,
      tournamentBestTitle,
      tournamentCount,
      maneuversEditions,
      onslaughtSeasons,
    } = await unicum.region(region).clans(tag).overview();
    // A tag colliding with a sibling route under `/api/{region}/clans/`
    // (`top`, `compare`, `search`, `languages`) answers 200 with that
    // endpoint's own payload, which carries no `clan`, so the render reached
    // `clanAddress(undefined)` and 500ed where a 404 was owed. See the same
    // guard on the player page for why this is checked on the shape rather
    // than against a list of names.
    if (!clan) return null;
    return {
      clan: clan as unknown as ClanFullInfo,
      ratings: ratings as unknown as ClanRatings,
      nameHistory: nameHistory as unknown as ClanNameHistoryEntry[],
      vehiclesCount: vehiclesCount ?? null,
      badges: (badges ?? []) as unknown as ClanRankBadgeData[],
      tournamentWins: tournamentWins ?? 0,
      tournamentFeaturedWins: tournamentFeaturedWins ?? 0,
      tournamentBestTitle: tournamentBestTitle ?? null,
      tournamentCount: tournamentCount ?? 0,
      maneuversEditions: maneuversEditions ?? null,
      onslaughtSeasons: onslaughtSeasons ?? null,
    };
  } catch (error) {
    // 400 as well as 404, for the reason the player page documents: `compare`
    // demands its own query params and answers 400 (`missing_tags`), so the
    // shape guard above never runs. Narrow on purpose, since this handler's
    // 503 is its cold-cache path.
    if (
      error instanceof UnicumError &&
      (error.status === 404 || error.status === 400)
    ) {
      return null;
    }
    // Not a failure: the endpoint is assembling this entity and asked us to
    // come back (see `lib/still-loading`). Marked rather than rendered, since
    // this page is `force-static` and a placeholder would be the ISR entry
    // everyone reads for the rest of the window.
    if (isStillLoading(error)) throwStillLoading(error);
    throw error;
  }
}

// ISR, not dynamic: the whole rendered profile is cached, so a navigation serves
// prerendered HTML instead of re-running the heavy clan-view render each time
// (measured 0.7-1.3s/nav while force-dynamic, vs ~50ms static). The section/mode
// nav is entirely client-side (tabs-view reads them from the URL), so this page
// reads no searchParams and stays static. Live data still hot-swaps via the
// clan SSE (LiveSync) client-side, and per-page-hit refreshes are enqueued by
// the client, exactly like the player page. On-demand generation (no
// generateStaticParams); the SDK loopback covers any build-time prerender.
export const dynamic = "force-static";
export const revalidate = 1800; // 30 min

/** Suffix and wording for the view being rendered, so each mode is a page of
 * its own rather than three copies of the same title. The wording lives in
 * `app/clans/detail/page`, keyed by the view. */
function viewCopy(
  view: ClanView,
  name: string,
  tag: string,
  regionLabel: string,
  members: string,
  t: TranslateFunction,
  maneuvers: string,
  onslaught: string,
): { title: string; description: string } {
  const key = view.mode === ClanMode.RandomBattles ? view.section : view.mode;
  const block =
    key === ClanMode.Stronghold
      ? "stronghold"
      : key === ClanMode.ClanWars
        ? "clan-wars"
        : key === ClanMode.Maneuvers
          ? "maneuvers"
        : key === ClanMode.Onslaught
          ? "onslaught"
        : key === ClanSection.Tanks
          ? "tanks"
          : key === ClanSection.Manage
            ? "manage"
            : "overview";
  const values = { name, tag, region: regionLabel, members, maneuvers, onslaught };
  return {
    title: t(`${block}.title`, values),
    description: t(`${block}.description`, values),
  };
}

/** What the mode row and the index need to know about each mode. The two
 * Overview reads are the ones the page body makes on every view, so Next
 * dedupes them within the render. */
async function loadModeSignals(
  region: Region,
  address: string,
  overview: NonNullable<Awaited<ReturnType<typeof loadOverview>>>,
): Promise<ClanModeSignals> {
  const clanApi = unicum.region(region).clans(address);
  const [stronghold, clanWars] = await Promise.all([
    clanApi.stronghold(),
    clanApi.clanWars(),
  ]);
  // Destructured rather than copied field by field: `onslaughtSeasons` is the
  // CLAN's season count here, but it shares its name with a player crest, and
  // `tests/validation/crests` refuses a crest field copied off a row.
  const { maneuversEditions, onslaughtSeasons } = overview;
  return {
    stronghold: stronghold as unknown as ClanStrongholdView,
    clanWars: clanWars as unknown as ClanGlobalMapView,
    maneuversEditions,
    onslaughtSeasons,
  };
}

export async function clanMetadata(
  region: string,
  tag: string,
  view: ClanView,
  locale: string,
): Promise<Metadata> {
  if (!isRegion(region)) return {};
  const decoded = decodeURIComponent(tag);
  const regionLabel = region.toUpperCase();
  // The Manage tab is a tool, not clan content: keep it out of the index.
  let noIndex = view.section === ClanSection.Manage;

  const [{ t }, { t: tGame }] = await Promise.all([
    getTranslation("app/clans/detail/page", locale),
    getTranslation("game/vocabulary", locale),
  ]);
  // The event's own name, as the reader's client writes it.
  const maneuvers = tGame("battle-formats.maneuvers");
  const onslaught = tGame("player-modes.onslaught");
  const overview = await loadOverview(region, decoded).catch(() => null);
  if (!overview) {
    const copy = viewCopy(view, "", decoded, regionLabel, "", t, maneuvers, onslaught);
    return constructMetadata({
      locale,
      title: copy.title.replace("[" + decoded + "]  ", "[" + decoded + "] "),
      description: t("missing.description", {
        tag: decoded,
        region: regionLabel,
      }),
      ogImage: `/api/og/${region}/clans/${encodeURIComponent(decoded)}`,
      // Static (ISR) page: pass the canonical explicitly, since generateCanonical()
      // reads headers() which isn't available during static generation (it would
      // otherwise fall back to the site root). Points at this view's own segment.
      canonical: clanViewHref(ROUTES.CLAN(region, decoded), view),
      googleIndexDefaultLocaleOnly: true,
      noIndex,
    });
  }
  const { clan } = overview;
  // A disbanded clan keeps its page: every link already pointing at it still
  // resolves, and the last roster it had is the part worth keeping. It is not
  // offered to a search engine though, because it describes a clan that no
  // longer exists, and WG frees its tag, so the same name may already belong to
  // one that does.
  if (clan.isDisbanded) noIndex = true;
  // The Videos tab is shown even empty (it invites the clan's first tactic),
  // but an empty one is thin content: keep it out of the index until it holds a
  // tactic. Same fetch the page makes, so it is deduped within this render.
  if (view.section === ClanSection.Videos && !noIndex) {
    const { videos } = await unicum
      .region(region)
      .clans(clan.tag)
      .videos()
      .catch(() => ({ videos: [] as unknown[] }));
    noIndex = videos.length === 0;
  }
  // A mode the clan has never played is one empty line, the same across every
  // such clan: out of the index, and out of the mode row too (see
  // `availableClanModes`), which reads the same signals so the two agree.
  if (
    view.section === ClanSection.Overview &&
    view.mode !== ClanMode.RandomBattles &&
    !noIndex
  ) {
    noIndex = !hasPlayedClanMode(
      await loadModeSignals(region, clanAddress(clan), overview),
      view.mode,
    );
  }
  const members = numberFormat(locale, INT_FORMAT).format(clan.membersCount);
  const copy = viewCopy(
    view,
    clan.name,
    clan.tag,
    regionLabel,
    members,
    t,
    maneuvers,
    onslaught,
  );
  return constructMetadata({
    locale,
    title: copy.title,
    description: copy.description,
    ogImage: `/api/og/${region}/clans/${encodeURIComponent(clanAddress(clan))}`,
    // Static (ISR) page: canonical must be explicit (see the not-found branch).
    // The address rather than the tag, so an archive's canonical is the one URL
    // that keeps meaning it after its tag has been taken by another clan.
    canonical: clanViewHref(ROUTES.CLAN(region, clanAddress(clan)), view),
    googleIndexDefaultLocaleOnly: true,
    noIndex,
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string; tag: string }>;
}): Promise<Metadata> {
  const { locale, region, tag } = await params;
  return clanMetadata(region, tag, DEFAULT_CLAN_VIEW, locale);
}

async function ClanPage({
  params,
}: {
  params: Promise<{ locale: string; region: string; tag: string }>;
}) {
  const { locale, region, tag } = await params;
  if (!isRegion(region)) notFound();
  return renderClanPage(
    region,
    decodeURIComponent(tag),
    DEFAULT_CLAN_VIEW,
    locale,
  );
}

// Render the profile inline (blocking on the clan fetches) rather than
// streaming it behind a Suspense skeleton: force-static prerenders the whole
// page, so the real stats land in the cached HTML. That keeps the `.md` twin
// and non-JS crawlers complete (a Suspense boundary would leave only the
// skeleton in `#page-content`, with the stats streamed into a hidden node only
// JS swaps in). `view` comes from the route segment, so only that view renders
// and its metadata match what is on screen.
export function renderClanPage(
  region: Region,
  decoded: string,
  view: ClanView,
  locale: string,
) {
  return (
    <ClanProfileServer
      region={region}
      decoded={decoded}
      view={view}
      locale={locale}
    />
  );
}

/** The data-dependent half of the page. Its overview + section fetches block the
 * render so the static prerender captures the full profile (see the note above). */
/**
 * The profile, measured.
 *
 * Wrapped here rather than at the page's export, because `withDictionaries`
 * returns the page as a child and React renders a child after its parent has
 * resolved: a trace opened at the export would close before this component had
 * made a single call. The view's own segment is in the label, since the six
 * tabs are six routes and the whole point of measuring is to see which of them
 * costs what.
 */
async function ClanProfileServer(props: ClanProfileProps) {
  const segment = props.view.section
    ? `/{region}/clans/{tag}/${props.view.segment ?? ""}`.replace(/\/$/, "")
    : "/{region}/clans/{tag}";
  return measuredRender(segment, () => clanProfileBody(props));
}

type ClanProfileProps = {
  region: Region;
  decoded: string;
  view: ClanView;
  /** Carried down only to keep the canonical-tag redirect in the reader's
   * language: a bare path would leave the proxy to guess it back. */
  locale: string;
};

async function clanProfileBody({
  region,
  decoded,
  view,
  locale,
}: {
  region: Region;
  decoded: string;
  view: ClanView;
  /** Carried down only to keep the canonical-tag redirect in the reader's
   * language: a bare path would leave the proxy to guess it back. */
  locale: string;
}) {
  const { section, mode } = view;
  const overview = await loadOverview(region, decoded);
  if (!overview) notFound();
  const { clan, ratings } = overview;

  // Send the visitor to the address this clan actually answers at: a different
  // casing (the lookup is case-insensitive), a tag the clan has since dropped,
  // which the repository resolves through the rename history instead of 404ing,
  // or the bare tag of a clan that has ended, which belongs to whoever holds it
  // today and so cannot be the archive's own address. Temporary, like the player
  // one: a freed tag can be taken by another clan.
  const address = clanAddress(clan);
  if (address !== decoded) {
    redirectLocalized(clanViewHref(ROUTES.CLAN(region, address), view), locale);
  }
  // Every sub-fetch goes through the ADDRESS, never the tag. For an archive
  // whose tag has since been taken, the tag resolves to the clan playing under
  // it now, so the page would draw this clan's header above that one's members.
  const clanApi = unicum.region(region).clans(address);

  // The Overview modes (Random Battles, Stronghold, Clan Wars) are always
  // loaded so switching between them is an instant client toggle with no
  // server round-trip, the same payloads LiveSync refetches client-side.
  // Tanks is the heavy aggregation, fetched only when it is the section
  // being rendered (deep links / SEO); otherwise the client loads it on
  // demand through SWR.
  const [
    members,
    previousClans,
    activity,
    stronghold,
    clanWars,
    vehicles,
    tournaments,
    videos,
    maneuvers,
    onslaught,
  ] = await Promise.all([
    clanApi.members(),
    clanApi.previousClans(),
    clanApi.activity(),
    clanApi.stronghold(),
    clanApi.clanWars(),
    section === ClanSection.Tanks ? clanApi.vehicles() : Promise.resolve(null),
    // Like Tanks: rendered here when it is the section being served, so the
    // table is in the HTML rather than fetched after hydration. Skipped
    // otherwise, since the read joins across the whole tournament archive and
    // most clans have never entered one.
    section === ClanSection.Tournaments
      ? clanApi.tournaments()
      : Promise.resolve(null),
    // Always, whatever the section: the nav needs the count to decide whether
    // to offer the tab, and it is a small read. Rendered here rather than
    // fetched by the browser so the tactics are in the HTML, which is what the
    // `.md` twin converts and what a crawler reads.
    clanApi.videos(),
    // Like Tournaments: in the HTML when it is the mode being served, so a
    // crawler reads the standings rather than a loading line. Caught, since a
    // clan the event never ranked is an answer and must not take the page down.
    mode === ClanMode.Maneuvers
      ? clanApi.maneuvers().catch(() => null)
      : Promise.resolve(null),
    // Same terms as Maneuvers: in the HTML when it is the mode served.
    mode === ClanMode.Onslaught
      ? clanApi.onslaught().catch(() => null)
      : Promise.resolve(null),
  ]);

  const initialData = {
    members: members.members,
    previousClans: previousClans.previousClans,
    events: activity.events,
    stronghold,
    clanWars,
  } as unknown as ClanTabsInitialData;
  // The mode row offers only what the clan has played, read from the same
  // signals the metadata keeps an empty mode out of the index with.
  // Destructured for the reason given in `loadModeSignals`.
  const { maneuversEditions, onslaughtSeasons } = overview;
  const modes = availableClanModes(
    {
      stronghold: stronghold as unknown as ClanStrongholdView,
      clanWars: clanWars as unknown as ClanGlobalMapView,
      maneuversEditions,
      onslaughtSeasons,
    },
    mode,
  );
  const initialVehicles = vehicles
    ? (vehicles.vehicles as unknown as ClanVehicleColumns)
    : null;
  const initialVideos = videos.videos as unknown as TankVideoCardData[];
  const initialTournaments = tournaments
    ? (tournaments as unknown as ClanTournamentRecord)
    : null;
  const initialManeuvers = maneuvers
    ? (maneuvers as unknown as ClanManeuversData)
    : null;
  const initialOnslaught = onslaught
    ? (onslaught as unknown as ClanOnslaughtData)
    : null;

  // The tabs, and everything else that builds a URL under this page, hang off
  // the address: on an archive whose tag has been retaken, a basePath built from
  // the tag would make every tab a link to the clan playing under it now.
  const basePath = ROUTES.CLAN(region, clanAddress(clan));

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-7xl",
        // A disbanded clan's page is an archive, and the whole of it reads as
        // one. Everything on it is still true, of the day the clan ended: the
        // roster, the ratings, the colour bands that rank a member against the
        // playerbase. Left in colour, all of that reads as a live comparison
        // with players who are still playing, which it is not, and the one word
        // saying so sits in a header a reader has usually scrolled past.
        //
        // `grayscale` rather than a dimmer opacity because the colour IS the
        // claim here: our tables encode a rating as a hue, so draining the hue
        // is what withdraws the claim while leaving every figure legible.
        clan.isDisbanded && "grayscale",
      )}
    >
      <JsonLd
        data={clanSchema({
          tag: clan.tag,
          name: clan.name,
          region: region.toUpperCase(),
          membersCount: clan.membersCount,
          url: `${APP.URL}${ROUTES.CLAN(region, clanAddress(clan))}`,
          description: `${clan.name} [${clan.tag}] World of Tanks clan on ${region.toUpperCase()}: ${clan.membersCount} members, WN8/WNX ratings, member rankings, recent join/leave activity.`,
          logo: clan.emblem,
        })}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: APP.NAME, url: `${APP.URL}${ROUTES.HOME(region)}` },
          { name: "Clans", url: `${APP.URL}${ROUTES.CLANS(region)}` },
          {
            name: `[${clan.tag}] ${clan.name}`,
            url: `${APP.URL}${ROUTES.CLAN(region, clanAddress(clan))}`,
          },
        ])}
      />
      <ClanProfile
        region={region}
        address={address}
        color={clan.color}
        basePath={basePath}
        activeSection={section}
        activeMode={mode}
        descriptionHtml={clan.descriptionHtml ?? null}
        initialClan={clan}
        initialRatings={ratings}
        initialData={initialData}
        initialVehicles={initialVehicles}
        initialTournaments={initialTournaments}
        initialManeuvers={initialManeuvers}
        initialOnslaught={initialOnslaught}
        initialVehiclesCount={overview.vehiclesCount ?? null}
        initialVideos={initialVideos}
        initialBadges={overview.badges}
        initialTournamentWins={overview.tournamentWins}
        initialTournamentFeaturedWins={overview.tournamentFeaturedWins}
        initialTournamentBestTitle={overview.tournamentBestTitle}
        initialTournamentCount={overview.tournamentCount}
        modes={modes}
        initialNameHistory={
          overview.nameHistory as unknown as ClanNameHistoryEntry[]
        }
      />
    </div>
  );
}

export default withDictionaries(
  "[locale]/(site)/[region]/clans/[tag]",
  ClanPage,
);
