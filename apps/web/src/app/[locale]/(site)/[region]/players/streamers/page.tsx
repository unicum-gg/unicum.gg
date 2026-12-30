import type { Metadata } from "next";
import { localizePath } from "@/lib/translations";
import { notFound, redirect } from "next/navigation";
import { StreamersLandingView } from "@/components/players/list/streamers/view";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { getTranslation } from "@/lib/translations.server";
import { isRegion, Region, REGION_LABEL } from "@unicum.gg/wargaming";
import { withDictionaries } from "@/components/dictionaries";

// ISR, like the boards beside it.
export const dynamic = "force-static";
export const revalidate = 1800;

export function generateStaticParams() {
  // EU lives at /players/streamers.
  return [{ region: Region.NA }, { region: Region.ASIA }];
}

/** This section's metadata, shared with the EU shortcut. */
export async function playerStreamersMetadata(
  region: Region,
  locale: string,
): Promise<Metadata> {
  const label = REGION_LABEL[region];
  const { t } = await getTranslation("app/players/streamers/page", locale);
  return constructMetadata({
    locale,
    title: t("title", { region: label }),
    description: t("description", { name: APP.NAME, region: label }),
    ogTitle: t("og-title"),
    ogSubtitle: t("og-subtitle", { region: label }),
    canonical: ROUTES.PLAYERS_STREAMERS(region),
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string }>;
}): Promise<Metadata> {
  const { locale, region } = await params;
  if (!isRegion(region)) return {};
  return playerStreamersMetadata(region, locale);
}

async function Page({
  params,
}: {
  params: Promise<{ locale: string; region: string }>;
}) {
  const { locale, region } = await params;
  if (!isRegion(region)) notFound();
  if (region === Region.EU) {
    redirect(localizePath(ROUTES.PLAYERS_STREAMERS(Region.EU), locale));
  }
  return <StreamersLandingView locale={locale} region={region} />;
}

export default withDictionaries("[locale]/(site)/[region]/players/streamers", Page);
