import type { Metadata } from "next";
import { TanksLandingView } from "@/components/players/list/tanks/view";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { getTranslation } from "@/lib/translations.server";
import { Region, REGION_LABEL } from "@unicum.gg/wargaming";
import { languageDisplayName } from "@/lib/language-name";
import {
  LANGUAGE_PEOPLE_NAMESPACE,
  LanguagePeople,
  languagePeople,
} from "@/lib/language-people";
import { withDictionaries } from "@/components/dictionaries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; language: string }>;
}): Promise<Metadata> {
  const { locale, language } = await params;
  const name = languageDisplayName(language, locale);
  const { t: tPeople } = await getTranslation(LANGUAGE_PEOPLE_NAMESPACE, locale);
  const people = languagePeople(tPeople, LanguagePeople.Players, language, locale);
  const label = REGION_LABEL[Region.EU];
  const { t } = await getTranslation("app/players/tanks/lang/strict/page", locale);
  return constructMetadata({
    locale,
    title: t("title", { language: name, players: people, region: label }),
    description: t("description", {
      name: APP.NAME,
      region: label,
      language: name,
    }),
    ogTitle: t("og-title", { language: name, players: people }),
    ogSubtitle: t("og-subtitle", { region: label }),
    canonical: ROUTES.PLAYERS_TANKS_BY_LANGUAGE(Region.EU, language, true),
  });
}

async function Page({
  params,
}: {
  params: Promise<{ locale: string; language: string }>;
}) {
  const { locale, language } = await params;
  return (
    <TanksLandingView
      locale={locale}
      region={Region.EU}
      language={language}
      strict={true}
    />
  );
}

export const dynamic = "force-static";
export const revalidate = 1800;

export default withDictionaries(
  "[locale]/(site)/players/tanks/lang/[language]/strict",
  Page,
);
