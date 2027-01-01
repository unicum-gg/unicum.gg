import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isRegion, type ServedRegion } from "@unicum.gg/wargaming";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { getTranslation } from "@/lib/translations.server";
import { withDictionaries } from "@/components/dictionaries";
import { BattlesView, loadBattlesOpening } from "@/components/battles/list/view";

// ISR like the other catalogue pages: the first page in the default order is
// prerendered so a navigation serves HTML, and everything a reader changes
// (order, filters, page) is asked for client-side through the URL.
export const dynamic = "force-static";
export const revalidate = 300;

/** The page's metadata, for one server or for all of them. */
export async function battlesMetadata(
  region: ServedRegion | null,
  locale: string,
): Promise<Metadata> {
  const { t } = await getTranslation("app/battles/page", locale);
  // The catalogue is offered on every server, China included, because its
  // players can fill it themselves: the upload form in the hero is the whole
  // reason the section was opened there. An address that lists NOTHING is still
  // thin content though, so it is kept out of the index until it holds a
  // battle, the way an empty clan Videos tab is. Judged on the view the page
  // serves rather than on what the realm holds anywhere, since that view is
  // what a crawler is shown, and only when the read answered: withholding a
  // full catalogue over a failed fetch is the worse of the two mistakes, and
  // the slower one to undo. Same call the list makes, so it is deduped within
  // this render.
  const opening = await loadBattlesOpening(region, locale);
  const noIndex = opening !== null && opening.total === 0;
  if (region === null) {
    return constructMetadata({
      locale,
      title: t("meta-title-all"),
      description: t("meta-description-all"),
      ogTitle: t("og-title"),
      ogSubtitle: t("og-subtitle-all"),
      canonical: ROUTES.BATTLES(null),
      noIndex,
    });
  }
  const label = region.toUpperCase();
  return constructMetadata({
    locale,
    title: t("meta-title", { region: label }),
    description: t("meta-description", { region: label }),
    ogTitle: t("og-title"),
    ogSubtitle: t("og-subtitle", { region: label }),
    canonical: ROUTES.BATTLES(region),
    noIndex,
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string }>;
}): Promise<Metadata> {
  const { locale, region } = await params;
  if (!isRegion(region)) return {};
  return battlesMetadata(region, locale);
}

async function BattlesPage({
  params,
}: {
  params: Promise<{ locale: string; region: string }>;
}) {
  const { locale, region } = await params;
  if (!isRegion(region)) notFound();
  // Europe is NOT redirected to `/battles` here, unlike every other section's
  // shortcut: that address is the catalogue across every server now, so
  // `/eu/battles` is a view of its own rather than the same page twice.
  return <BattlesView region={region} locale={locale} />;
}

export default withDictionaries("[locale]/(site)/[region]/battles", BattlesPage);
