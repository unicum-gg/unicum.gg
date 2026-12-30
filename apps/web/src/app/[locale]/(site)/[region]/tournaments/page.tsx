import { Interpolate } from "@/components/interpolate";
import type { Metadata } from "next";
import { localizePath } from "@/lib/translations";
import { notFound, redirect } from "next/navigation";
import {
  isRegion,
  Region,
  REGION_EMOJI,
  REGION_LABEL,
} from "@unicum.gg/wargaming";
import {
  TournamentsBoard,
  type TournamentListRow,
} from "@/components/tournaments/list/board";
import {
  TOURNAMENTS_PAGE_SIZE,
  tournamentRangeBound,
} from "@/components/tournaments/list/query";
import { assertPageInRange } from "@/lib/pagination";
import { PaginationRelLinks } from "@/components/pagination-rel-links";
import { Panel, PanelContent, PanelSeparator } from "@/components/panel";
import { MyTournaments } from "@/components/tournaments/list/mine";
import { TournamentSchedule } from "@/components/tournaments/list/schedule";
import { TournamentShow } from "@unicum.gg/shared";
import type { TournamentFacetOptions } from "@unicum.gg/core/tournaments/read";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { getTranslation } from "@/lib/translations.server";
import { buildSafe, unicum } from "@/services/sdk";
import { withDictionaries } from "@/components/dictionaries";
import { CalendarCrossLink } from "@/components/calendar/cross-link";

// ISR like the other catalogue pages: the list moves only as tournaments open
// and settle, and a navigation should serve prerendered HTML rather than pay a
// render. Short revalidate because registration counts move while a tournament
// is open.
export const dynamic = "force-static";
export const revalidate = 900;

/**
 * One page of the catalogue, as the server cuts it.
 *
 * It used to be a window of a hundred rows that the browser filtered, sorted
 * and paginated, which meant page 2 was the last page any reader could reach:
 * 100 of China's 1,308 tournaments and 100 of Europe's 13,548. Everything is
 * reachable now because the server answers each view, and the catch is that
 * this page is ISR, so the only view it can prerender is the one with no
 * filters on it. That is the view a crawler indexes and the one nearly every
 * reader opens; the board fetches anything else in the browser.
 *
 * `show` is left unset deliberately: the endpoint answers with the slice the
 * realm is worth opening on, and says which it picked in `opensOn`.
 */
async function loadPage(region: Region, page: number) {
  return buildSafe(
    () =>
      unicum.region(region).tournaments.list({
        limit: TOURNAMENTS_PAGE_SIZE,
        offset: (page - 1) * TOURNAMENTS_PAGE_SIZE,
      }),
    {
      results: [],
      totalCount: 0,
      facets: { modes: [], sizes: [], tiers: [], hasFeatured: false },
      catalogueCount: 0,
      opensOn: TournamentShow.All,
    },
  );
}

/**
 * This section's own metadata, shared by the regional page and the EU shortcut
 * at its region-less address. The shortcut used to write its own, in English
 * whatever the reader's language, while this one read the page heading's
 * `{tournaments}` template and printed the placeholder raw in the title.
 */
export async function tournamentsMetadata(
  region: Region,
  locale: string,
): Promise<Metadata> {
  const regionLabel = REGION_LABEL[region];
  const [{ t }, { t: tGame }] = await Promise.all([
    getTranslation("app/tournaments/page", locale),
    getTranslation("game/vocabulary", locale),
  ]);
  const tournaments = tGame("features.tournaments");
  return constructMetadata({
    locale,
    title: t("meta-title", { tournaments, region: regionLabel }),
    description: t("description", { region: regionLabel }),
    ogTitle: tournaments,
    ogSubtitle: t("og-subtitle", { region: regionLabel }),
    canonical: ROUTES.TOURNAMENTS(region),
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string }>;
}): Promise<Metadata> {
  const { locale, region } = await params;
  if (!isRegion(region)) return {};
  return tournamentsMetadata(region, locale);
}

async function TournamentsPage({
  params,
}: {
  params: Promise<{ locale: string; region: string }>;
}) {
  const { locale, region } = await params;
  if (!isRegion(region)) notFound();
  // EU lives at /tournaments, the same shortcut /players and /maps carry, so
  // the two paths are not one page under two URLs. The redirect belongs to THIS
  // route and not to the render below, which the shortcut also calls: sharing
  // it sent /tournaments to itself.
  if (region === Region.EU) redirect(localizePath(ROUTES.TOURNAMENTS(Region.EU), locale));
  return renderTournaments(region, locale);
}

/** The catalogue itself, shared by the regional route, the EU shortcut and
 * both of their `/page/<n>` twins. */
export async function renderTournaments(
  region: Region,
  locale: string,
  page = 1,
) {
  const { t } = await getTranslation("app/tournaments/page", locale);
  const { t: tGame } = await getTranslation("game/vocabulary", locale);
  const payload = await loadPage(region, page);
  const { totalCount } = payload;
  // The spec types these as the string unions it documents; our own enums are
  // the same values, and the board reads them as enums like the rest of the
  // site does.
  const rows = payload.results as unknown as TournamentListRow[];
  const facets = payload.facets as unknown as TournamentFacetOptions;
  const opensOn = payload.opensOn as TournamentShow;
  // A page past the end is a 404 rather than an empty board: rendering nothing
  // would make every number anybody tries a live URL, and the catalogue would
  // have no last page. Judged on the catalogue rather than on the slice this
  // render happens to be of (see `tournamentRangeBound`).
  assertPageInRange(page, tournamentRangeBound(payload), TOURNAMENTS_PAGE_SIZE);
  // What a reader can act on right now. It is the slice's own total and not a
  // count of the rows on screen, which is what it used to be: the endpoint
  // answers with the open slice wherever anything is on, so this is every open
  // tournament on the realm rather than however many of them fitted in the
  // window we had fetched.
  const live = opensOn === TournamentShow.Open ? totalCount : 0;

  return (
    <div className="mx-auto w-full max-w-7xl">
      {/* Read by Bing rather than by Google, which dropped them in 2019: the
          crawlable links in the pager are what carries the chain. */}
      <PaginationRelLinks
        path={ROUTES.TOURNAMENTS(region)}
        page={page}
        total={totalCount}
        size={TOURNAMENTS_PAGE_SIZE}
        locale={locale}
      />
      {/* The site's listing hero, the same one /maps, /tanks and /clans open
          with, so this section reads as a sibling rather than its own design. */}
      <Panel>
        <PanelContent className="px-4 py-12 text-center">
          <div className="mb-2 text-sm tracking-wide text-fd-muted-foreground uppercase">
            {REGION_EMOJI[region]} {REGION_LABEL[region]}
          </div>
          <h1 className="font-heading text-4xl font-bold tracking-tight md:text-5xl">
            <Interpolate
              template={t("title")}
              values={{
                tournaments: (
                  <span className="text-brand">{tGame("features.tournaments")}</span>
                ),
              }}
            />
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground">
            {live > 0
              ? t("intro-live", { count: live, region: REGION_LABEL[region] })
              : t("intro-quiet", { region: REGION_LABEL[region] })}
          </p>
        </PanelContent>
      </Panel>

      {/* The timetable before the catalogue: "what is on tonight" is the
          question this page gets opened with, and a list sorted by date answers
          it only after the reader has done the arithmetic. It carries its own
          separator, since it renders nothing when nothing is scheduled ahead. */}
      {/* Ahead of the timetable: a reader who has played wants their own record
          first. Renders nothing when signed out, and carries its own separator
          for the same reason the schedule does. */}
      <MyTournaments />

      <TournamentSchedule region={region} rows={rows} />

      <PanelSeparator />

      <TournamentsBoard
        region={region}
        rows={rows}
        totalCount={totalCount}
        facets={facets}
        opensOn={opensOn}
        page={page}
      />

      <PanelSeparator />
      <CalendarCrossLink region={region} locale={locale} />
    </div>
  );
}

export default withDictionaries(
  "[locale]/(site)/[region]/tournaments",
  TournamentsPage,
);
