import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CompetitivePlayersView } from "@/components/players/list/tournaments/view";
import { withDictionaries } from "@/components/dictionaries";
import { battleTypeName } from "@/components/game-name";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { localizePath } from "@/lib/translations";
import { getTranslation } from "@/lib/translations.server";
import { BattleType } from "@unicum.gg/shared";
import { isRegion, Region, REGION_LABEL } from "@unicum.gg/wargaming";

// ISR: the board is rebuilt nightly, so half an hour is far inside its pace.
export const dynamic = "force-static";
export const revalidate = 1800;

/**
 * This section's own metadata, shared by the regional page and the EU shortcut
 * at its region-less address.
 */
export async function competitivePlayersMetadata(
  region: Region,
  locale: string,
): Promise<Metadata> {
  const label = REGION_LABEL[region];
  const [{ t }, { t: tGame }] = await Promise.all([
    getTranslation("app/players/tournaments/page", locale),
    getTranslation("game/vocabulary", locale),
  ]);
  const mode = battleTypeName(BattleType.Onslaught, tGame);
  return constructMetadata({
    locale,
    title: t("title", { mode, region: label }),
    description: t("description", { name: APP.NAME, mode, region: label }),
    ogTitle: t("og-title", { mode }),
    ogSubtitle: t("og-subtitle", { region: label }),
    canonical: ROUTES.PLAYERS_TOURNAMENTS(region),
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string }>;
}): Promise<Metadata> {
  const { locale, region } = await params;
  if (!isRegion(region)) return {};
  return competitivePlayersMetadata(region, locale);
}

async function Page({
  params,
}: {
  params: Promise<{ locale: string; region: string }>;
}) {
  const { locale, region } = await params;
  if (!isRegion(region)) notFound();
  if (region === Region.EU)
    redirect(localizePath(ROUTES.PLAYERS_TOURNAMENTS(Region.EU), locale));
  return <CompetitivePlayersView locale={locale} region={region} />;
}

export default withDictionaries(
  "[locale]/(site)/[region]/players/tournaments",
  Page,
);
