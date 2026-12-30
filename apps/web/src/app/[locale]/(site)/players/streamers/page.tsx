import type { Metadata } from "next";
import { playerStreamersMetadata } from "@/app/[locale]/(site)/[region]/players/streamers/page";
import { StreamersLandingView } from "@/components/players/list/streamers/view";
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
  return playerStreamersMetadata(Region.EU, locale);
}

async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <StreamersLandingView locale={locale} region={Region.EU} />;
}

export default withDictionaries("[locale]/(site)/players/streamers", Page);
