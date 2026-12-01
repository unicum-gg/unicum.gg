import type { Metadata } from "next";
import { clanlessMetadata } from "@/app/[locale]/(site)/[region]/players/clanless/page";
import { ClanlessView } from "@/components/players/list/clanless/view";
import { Region } from "@unicum.gg/wargaming";
import { withDictionaries } from "@/components/dictionaries";

export const dynamic = "force-static";
export const revalidate = 1800;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; language: string }>;
}): Promise<Metadata> {
  const { locale, language } = await params;
  return clanlessMetadata(Region.EU, locale, language);
}

async function Page({
  params,
}: {
  params: Promise<{ locale: string; language: string }>;
}) {
  const { locale, language } = await params;
  return <ClanlessView locale={locale} region={Region.EU} language={language} />;
}

export default withDictionaries("[locale]/(site)/players/clanless/lang/[language]", Page);
