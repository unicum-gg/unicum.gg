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
import { Panel, PanelContent, PanelSeparator } from "@/components/panel";
import { MyTournaments } from "@/components/tournaments/list/mine";
import { TournamentSchedule } from "@/components/tournaments/list/schedule";
import { isTournamentLive, isTournamentOpen } from "@unicum.gg/shared";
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

// One page of the catalogue, deep enough to cover a season of dailies plus every
// open tournament, without shipping the whole 2018-onwards archive to a browser
// that only wanted to know what is on tonight.
const PAGE_SIZE = 100;

async function loadRows(region: Region): Promise<TournamentListRow[]> {
  const res = await buildSafe(
    () => unicum.region(region).tournaments.list({ limit: PAGE_SIZE }),
    { results: [], totalCount: 0 },
  );
  return res.results as unknown as TournamentListRow[];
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

/** The catalogue itself, shared by the regional route and the EU shortcut. */
export async function renderTournaments(region: Region, locale: string) {
  const { t } = await getTranslation("app/tournaments/page", locale);
  const { t: tGame } = await getTranslation("game/vocabulary", locale);
  const rows = await loadRows(region);
  // What a reader can act on right now, which is the one number worth putting
  // in the intro: the page holds a window of the archive, so a total would say
  // how much we fetched rather than how much there is.
  const live = rows.filter(
    (r) => isTournamentOpen(r.status) || isTournamentLive(r.status),
  ).length;

  return (
    <div className="mx-auto w-full max-w-7xl">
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
              ? t(live === 1 ? "live-one" : "live-many", {
                  count: live,
                  region: REGION_LABEL[region],
                })
              : t("no-live", { region: REGION_LABEL[region] })}{" "}
            {t("what-you-find")}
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

      <TournamentsBoard region={region} rows={rows} />

      <PanelSeparator />
      <CalendarCrossLink region={region} locale={locale} />
    </div>
  );
}

export default withDictionaries(
  "[locale]/(site)/[region]/tournaments",
  TournamentsPage,
);
