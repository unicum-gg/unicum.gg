import type { Metadata } from "next";
import { competitiveClansMetadata } from "@/app/[locale]/(site)/[region]/clans/tournaments/page";
import { CompetitiveClansView } from "@/components/clans/list/tournaments/view";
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
  return competitiveClansMetadata(Region.EU, locale);
}

async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <CompetitiveClansView locale={locale} region={Region.EU} />;
}

export default withDictionaries("[locale]/(site)/clans/tournaments", Page);
