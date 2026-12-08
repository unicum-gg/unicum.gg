import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  loadTankTab,
  tankMetadata,
} from "@/app/[locale]/(site)/[region]/tanks/[slug]/(detail)/page";
import { loadTankMarkHolders } from "@/app/[locale]/(site)/[region]/tanks/[slug]/detail";
import { TankMarksMastery } from "@/components/tanks/detail/marks/mastery";
import { TankMarkHolders } from "@/components/tanks/detail/marks/holders";
import { TankDetailTab } from "@/components/tanks/detail/tabs";
import { isRegion } from "@unicum.gg/wargaming";
import { withDictionaries } from "@/components/dictionaries";

// The Marks tab as its own route, so a render builds this tab alone instead of
// all three (see tabs.ts). Same ISR settings as the base page.
export const dynamic = "force-static";
export const revalidate = 1800; // 30 min

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, region, slug } = await params;
  return tankMetadata(region, slug, TankDetailTab.Marks, locale);
}

async function TankMarksPage({
  params,
}: {
  params: Promise<{ locale: string; region: string; slug: string }>;
}) {
  const { locale, region, slug } = await params;
  if (!isRegion(region)) notFound();
  const [detail, marked] = await Promise.all([
    loadTankTab(region, slug, TankDetailTab.Marks, locale),
    loadTankMarkHolders(region, slug),
  ]);
  return (
    <>
    <TankMarksMastery locale={locale}
      moe={detail.moe}
      mom={detail.mom}
      moeHistory={detail.moeHistory}
      momHistory={detail.momHistory}
      serverStats={detail.serverStats}
      moeHolders={marked.counts}
      tankName={detail.meta.name}
    />
    <TankMarkHolders
      region={region}
      slug={detail.slug}
      tankName={detail.meta.name}
      holders={marked.holders}
      threeMarkHolders={marked.counts.mark3}
    />
    </>
  );
}

export default withDictionaries(
  "[locale]/(site)/[region]/tanks/[slug]/(detail)/marks",
  TankMarksPage,
);
