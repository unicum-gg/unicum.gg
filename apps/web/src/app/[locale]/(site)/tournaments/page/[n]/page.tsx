import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  renderTournaments,
  tournamentsMetadata,
} from "@/app/[locale]/(site)/[region]/tournaments/page";
import { paginatedMetadata } from "@/lib/metadata";
import { parsePageNumber } from "@/lib/page-number";
import { Region } from "@unicum.gg/wargaming";
import { withDictionaries } from "@/components/dictionaries";

// One page of the EU shortcut, at `/tournaments/page/<n>`. The proxy rewrites
// `?page=<n>` here and sends this path back to the query form.
export const dynamic = "force-static";
export const revalidate = 900;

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
  return paginatedMetadata(await tournamentsMetadata(Region.EU, locale), {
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
  return renderTournaments(Region.EU, locale, page);
}

export default withDictionaries("[locale]/(site)/tournaments/page/[n]", Page);
