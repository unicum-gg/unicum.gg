import type { Metadata } from "next";
import { localizePath } from "@/lib/translations";
import { notFound, redirect } from "next/navigation";
import { clanlessMetadata } from "@/app/[locale]/(site)/[region]/players/clanless/page";
import { ClanlessView } from "@/components/players/list/clanless/view";
import ROUTES from "@/constants/routes";
import { isRegion, Region } from "@unicum.gg/wargaming";
import { withDictionaries } from "@/components/dictionaries";

// ISR, prerendered on demand: a language nobody reads costs nothing.
export const dynamic = "force-static";
export const revalidate = 1800;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string; language: string }>;
}): Promise<Metadata> {
  const { locale, region, language } = await params;
  if (!isRegion(region)) return {};
  return clanlessMetadata(region, locale, language);
}

async function Page({
  params,
}: {
  params: Promise<{ locale: string; region: string; language: string }>;
}) {
  const { locale, region, language } = await params;
  if (!isRegion(region)) notFound();
  if (region === Region.EU) {
    redirect(localizePath(ROUTES.PLAYERS_CLANLESS_BY_LANGUAGE(Region.EU, language), locale));
  }
  return <ClanlessView locale={locale} region={region} language={language} />;
}

export default withDictionaries(
  "[locale]/(site)/[region]/players/clanless/lang/[language]",
  Page,
);
