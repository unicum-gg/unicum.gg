import type { Metadata } from "next";
import { competitivePlayersMetadata } from "@/app/[locale]/(site)/[region]/players/tournaments/page";
import { CompetitivePlayersView } from "@/components/players/list/tournaments/view";
import { withDictionaries } from "@/components/dictionaries";
import { Region } from "@unicum.gg/wargaming";

export const dynamic = "force-static";
export const revalidate = 1800;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return competitivePlayersMetadata(Region.EU, locale);
}

async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <CompetitivePlayersView locale={locale} region={Region.EU} />;
}

export default withDictionaries("[locale]/(site)/players/tournaments", Page);
