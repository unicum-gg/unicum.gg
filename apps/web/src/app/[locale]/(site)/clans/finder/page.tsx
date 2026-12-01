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
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return clanFinderMetadata(Region.EU, locale, null);
}

async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <ClanFinderView locale={locale} region={Region.EU} language={null} />;
}

export default withDictionaries("[locale]/(site)/clans/finder", Page);
