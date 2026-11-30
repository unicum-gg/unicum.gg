import { numberFormat } from "@/lib/format";
import { Interpolate } from "@/components/interpolate";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Panel, PanelContent, PanelSeparator } from "@/components/panel";
import { TanksIndex } from "@/components/tanks/list";
import { TanksVideosTab } from "@/components/tanks/list/videos";
import {
  TankSpotlight,
  type SpotlightTankRow,
} from "@/components/tanks/spotlight";
import { toCommunityBattles } from "@/components/tanks/list/videos/row";
import { tankTabCopy } from "@/components/tanks/list/copy";
import {
  TankGroup,
  buildMasteryItems,
  buildMoeItems,
  buildSpecItems,
  buildStatsItems,
  groupForTab,
  type TankListItem,
} from "@/components/tanks/list/build";
import { TankTab, tankTabHref } from "@/components/tanks/list/tabs";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { getTranslation } from "@/lib/translations.server";
import { buildSafe, unicum } from "@/services/sdk";
import {
  Region,
  isRegion,
  REGION_EMOJI,
  REGION_LABEL,
} from "@unicum.gg/wargaming";
import { withDictionaries } from "@/components/dictionaries";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

// ISR like the other landings: served as prerendered HTML, revalidated in the
// background. The active tab and filters are read client-side from the URL
// (TanksIndex + useTankFilters sync them from the query string), so the page
// never needs searchParams and can be static.
export const dynamic = "force-static";
export const revalidate = 600;

export function generateStaticParams() {
  // EU lives at /tanks (handled by app/tanks/page.tsx), so only NA and ASIA are
  // enumerated here. Exposing the params also lets next-sitemap pick the routes
  // up at build time.
  return [{ region: Region.NA }, { region: Region.ASIA }];
}

export async function tanksIndexMetadata(
  region: string,
  tab: TankTab,
  locale: string,
): Promise<Metadata> {
  if (!isRegion(region)) return {};
  const { t } = await getTranslation("components/tanks/list/copy", locale);
  const { title, description, ogTitle, ogSubtitle } = tankTabCopy(
    tab,
    region.toUpperCase(),
    t,
  );
  return constructMetadata({
    locale,
    title,
    description,
    ogTitle,
    ogSubtitle,
    // Static (ISR) page: canonical must be explicit, since generateCanonical()
    // reads headers() which isn't available during static generation. Points at
    // this tab's own segment so the five don't compete.
    canonical: tankTabHref(ROUTES.TANKS(region), tab),
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string }>;
}): Promise<Metadata> {
  const { locale, region } = await params;
  return tanksIndexMetadata(region, TankTab.Performances, locale);
}

async function TanksIndexPage({
  params,
}: {
  params: Promise<{ locale: string; region: string }>;
}) {
  const { locale, region } = await params;
  if (!isRegion(region)) notFound();
  return renderTanksIndex(region, locale);
}

export async function renderTanksIndex(
  region: Region,
  locale: string,
  activeTab: TankTab = TankTab.Performances,
) {
  // Videos are not a view of the tank table: they read their own endpoint and
  // render their own panel, so they leave the group loading below untouched.
  if (activeTab === TankTab.Videos) {
    const { videos } = await buildSafe(() => unicum.region(region).videos(), {
      videos: [],
    });
    const list = toCommunityBattles(
      videos as unknown as Parameters<typeof toCommunityBattles>[0],
    );
    return (
      <TanksIndexShell
        region={region}
        locale={locale}
        tab={activeTab}
        count={numberFormat(locale, INT_FORMAT).format(list.length)}
      >
        <TanksVideosTab
          region={region}
          battles={list}
          basePath={ROUTES.TANKS(region)}
        />
      </TanksIndexShell>
    );
  }

  // Only the active tab's data group is fetched + embedded here; the client lazy-
  // loads the other tabs on demand (see components/tanks/list/load-group). This
  // keeps the initial payload to one group instead of all five (~5x smaller) and
  // means a cold ISR revalidation fetches 1-2 endpoints, not 5. The shared
  // builders (list/build) produce the exact same rows the client would.
  const api = unicum.region(region).tanks;
  const EMPTY = { results: [] };
  const group = groupForTab(activeTab);
  let items: TankListItem[];
  if (group === TankGroup.Specs) {
    const [specifications, economics] = await Promise.all([
      buildSafe(() => api.specifications(), EMPTY),
      buildSafe(() => api.economics(), EMPTY),
    ]);
    items = buildSpecItems(
      specifications.results as Parameters<typeof buildSpecItems>[0],
      economics.results as Parameters<typeof buildSpecItems>[1],
    );
  } else if (group === TankGroup.Moe) {
    const moe = await buildSafe(() => api.marksOfExcellence(), EMPTY);
    items = buildMoeItems(moe.results as Parameters<typeof buildMoeItems>[0]);
  } else if (group === TankGroup.Mastery) {
    const mastery = await buildSafe(() => api.marksOfMastery(), EMPTY);
    items = buildMasteryItems(
      mastery.results as Parameters<typeof buildMasteryItems>[0],
    );
  } else {
    const perf = await buildSafe(() => api.list(), EMPTY);
    items = buildStatsItems(perf.results as Parameters<typeof buildStatsItems>[0]);
  }

  return (
    <TanksIndexShell
      region={region}
      locale={locale}
      tab={activeTab}
      // An event's bots and bosses are a page each but not part of what "every
      // vehicle in World of Tanks" means to a reader, so they are not counted.
      count={numberFormat(locale, INT_FORMAT).format(
        items.filter((t) => !t.isBot).length,
      )}
    >
      <TanksIndex
        tanks={items}
        region={region}
        activeTab={activeTab}
        basePath={ROUTES.TANKS(region)}
      />
    </TanksIndexShell>
  );
}

/** The index's heading and region line, then the new vehicles, above whichever
 * tab is showing. The vehicles sit above the tabs rather than in one of them:
 * they are what a reader opening the catalogue has the least chance of finding
 * by sorting it. */
async function TanksIndexShell({
  region,
  locale,
  tab,
  count,
  children,
}: {
  region: Region;
  locale: string;
  tab: TankTab;
  count: string;
  children: React.ReactNode;
}) {
  const [{ t }, spotlight] = await Promise.all([
    getTranslation("components/tanks/list/copy", locale),
    buildSafe(
      () =>
        unicum
          .region(region)
          .tanks.spotlight()
          .then((r) => r.tanks as unknown as SpotlightTankRow[]),
      [] as SpotlightTankRow[],
    ),
  ]);
  const copy = tankTabCopy(tab, REGION_LABEL[region], t);
  return (
    <div className="mx-auto w-full max-w-7xl">
      <Panel>
        <PanelContent className="px-4 py-12 text-center">
          <div className="mb-2 text-sm uppercase tracking-wide text-fd-muted-foreground">
            {REGION_EMOJI[region]} {REGION_LABEL[region]}
          </div>
          <h1 className="font-heading text-4xl font-bold tracking-tight md:text-5xl">
            <Interpolate
              template={copy.heading}
              wrap={{
                accent: (text) => <span className="text-brand">{text}</span>,
              }}
            />
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground">
            {copy.intro(count)}
          </p>
        </PanelContent>
      </Panel>

      <PanelSeparator />

      {spotlight.length > 0 ? (
        <>
          <TankSpotlight region={region} tanks={spotlight} />
          <PanelSeparator />
        </>
      ) : null}

      {children}
    </div>
  );
}

export default withDictionaries(
  "[locale]/(site)/[region]/tanks",
  TanksIndexPage,
);
