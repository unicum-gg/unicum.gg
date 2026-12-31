import type { Metadata } from "next";
import { withDictionaries } from "@/components/dictionaries";
import { BattlesView } from "@/components/battles/list/view";
import { battlesMetadata } from "@/app/[locale]/(site)/[region]/battles/page";

// The catalogue across EVERY server, which is what this section is.
//
// Not the EU shortcut that `/tournaments` and `/players` are at their own
// region-less addresses, and that is the one place the site breaks that
// convention. A rating only compares within its realm, so those sections have
// to mean one; a map, a vehicle and a damage figure mean the same everywhere,
// so cutting the recordings four ways left Europe's 3,777 as the section and
// three pages that read as broken. `/{region}/battles` is this list narrowed,
// and the hero says which of the two a reader is on.
export const dynamic = "force-static";
export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return battlesMetadata(null, locale);
}

async function AllBattles({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return <BattlesView region={null} locale={locale} />;
}

export default withDictionaries("[locale]/(site)/battles", AllBattles);
