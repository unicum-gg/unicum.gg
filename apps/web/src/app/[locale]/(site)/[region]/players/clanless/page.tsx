import type { Metadata } from "next";
import { localizePath } from "@/lib/translations";
import { notFound, redirect } from "next/navigation";
import { ClanlessView } from "@/components/players/list/clanless/view";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { getTranslation } from "@/lib/translations.server";
import { languageDisplayName } from "@/lib/language-name";
import { isRegion, Region, REGION_LABEL } from "@unicum.gg/wargaming";
import { withDictionaries } from "@/components/dictionaries";

// ISR, like the boards beside it: the pool it lists is rebuilt hourly, and the
// ranking for one subject happens in the browser, so the page itself is the
// same for every reader.
export const dynamic = "force-static";
export const revalidate = 1800;

export function generateStaticParams() {
  // EU lives at the region-less address; only NA and ASIA are enumerated here.
  return [{ region: Region.NA }, { region: Region.ASIA }];
}

/**
 * This section's metadata, shared by its four routes (regional and EU, plain
 * and per language), so the copies cannot drift apart.
 */
export async function clanlessMetadata(
  region: Region,
  locale: string,
  language: string | null,
): Promise<Metadata> {
  const label = REGION_LABEL[region];
  const { t } = await getTranslation("app/players/clanless/page", locale);
  const name = language ? languageDisplayName(language, locale) : "";
  const key = language ? "language" : "plain";
  return constructMetadata({
    locale,
    title: t(`${key}.title`, { region: label, language: name }),
    description: t(`${key}.description`, {
      name: APP.NAME,
      region: label,
      language: name,
    }),
    ogTitle: t(`${key}.og-title`, { language: name }),
    ogSubtitle: t("og-subtitle", { region: label }),
    canonical: language
      ? ROUTES.PLAYERS_CLANLESS_BY_LANGUAGE(region, language)
      : ROUTES.PLAYERS_CLANLESS(region),
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string }>;
}): Promise<Metadata> {
  const { locale, region } = await params;
  if (!isRegion(region)) return {};
  return clanlessMetadata(region, locale, null);
}

async function Page({
  params,
}: {
  params: Promise<{ locale: string; region: string }>;
}) {
  const { locale, region } = await params;
  if (!isRegion(region)) notFound();
  if (region === Region.EU) {
    redirect(localizePath(ROUTES.PLAYERS_CLANLESS(Region.EU), locale));
  }
  return <ClanlessView locale={locale} region={region} language={null} />;
}

export default withDictionaries("[locale]/(site)/[region]/players/clanless", Page);
