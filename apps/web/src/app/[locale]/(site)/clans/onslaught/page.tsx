import type { Metadata } from "next";
import { onslaughtClansMetadata } from "@/app/[locale]/(site)/[region]/clans/onslaught/page";
import { OnslaughtClansView } from "@/components/clans/list/onslaught/view";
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
  return onslaughtClansMetadata(Region.EU, locale);
}

async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <OnslaughtClansView locale={locale} region={Region.EU} />;
}

export default withDictionaries("[locale]/(site)/clans/onslaught", Page);
