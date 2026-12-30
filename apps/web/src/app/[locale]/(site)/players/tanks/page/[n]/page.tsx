import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { playerTanksMetadata } from "@/app/[locale]/(site)/[region]/players/tanks/page";
import { TanksLandingView } from "@/components/players/list/tanks/view";
import { paginatedMetadata } from "@/lib/metadata";
import { parsePageNumber } from "@/lib/page-number";
import { Region } from "@unicum.gg/wargaming";
import { withDictionaries } from "@/components/dictionaries";

// One page of the EU shortcut, at `/players/tanks/page/<n>`. The proxy rewrites
// `?page=<n>` here and sends this path back to the query form.
export const dynamic = "force-static";
export const revalidate = 1800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; n: string }>;
}): Promise<Metadata> {
  const { locale, n } = await params;
  const page = parsePageNumber(n);
  if (page === null) return {};
  return paginatedMetadata(await playerTanksMetadata(Region.EU, locale), {
    page,
    locale,
  });
}

async function Page({
  params,
}: {
  params: Promise<{ locale: string; n: string }>;
}) {
  const { locale, n } = await params;
  const page = parsePageNumber(n);
  if (page === null) notFound();
  return (
    <TanksLandingView
      locale={locale}
      region={Region.EU}
      language={null}
      page={page}
    />
  );
}

export default withDictionaries("[locale]/(site)/players/tanks/page/[n]", Page);
