import type { Metadata } from "next";
import { clanFinderMetadata } from "@/app/[locale]/(site)/[region]/clans/finder/page";
import { ClanFinderView } from "@/components/clans/finder/view";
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
  return clanFinderMetadata(Region.EU, locale, language);
}

async function Page({
  params,
}: {
  params: Promise<{ locale: string; language: string }>;
}) {
  const { locale, language } = await params;
  return <ClanFinderView locale={locale} region={Region.EU} language={language} />;
}

export default withDictionaries("[locale]/(site)/clans/finder/lang/[language]", Page);
