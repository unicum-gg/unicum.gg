import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  renderTournaments,
  tournamentsMetadata,
} from "@/app/[locale]/(site)/[region]/tournaments/page";
import PAGINATION from "@/constants/pagination";
import ROUTES from "@/constants/routes";
import { paginatedMetadata } from "@/lib/metadata";
import { parsePageNumber } from "@/lib/page-number";
import { localizePath } from "@/lib/translations";
import { isRegion, Region } from "@unicum.gg/wargaming";
import { withDictionaries } from "@/components/dictionaries";

// One page of the catalogue, at `/page/<n>`.
//
// Never the address a reader sees: `proxy.ts` rewrites `?page=<n>` here and
// sends this path back to the query form, so the section has one public URL per
// page and the canonical below declares that one. The route exists because a
// static page cannot read a query param, and until it did, page 2 was the last
// page of this catalogue anybody could reach: the board was handed a hundred
// rows and paginated them in the browser, which left 1,208 of China's 1,308
// tournaments and 13,448 of Europe's behind a wall with no door.
export const dynamic = "force-static";
export const revalidate = 900;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string; n: string }>;
}): Promise<Metadata> {
  const { locale, region, n } = await params;
  const page = parsePageNumber(n);
  if (page === null || !isRegion(region)) return {};
  return paginatedMetadata(await tournamentsMetadata(region, locale), {
    page,
    locale,
  });
}

async function Page({
  params,
}: {
  params: Promise<{ locale: string; region: string; n: string }>;
}) {
  const { locale, region, n } = await params;
  const page = parsePageNumber(n);
  if (page === null || !isRegion(region)) notFound();
  // EU reads at the region-less address, its pages included, like the section.
  if (region === Region.EU) {
    redirect(
      `${localizePath(ROUTES.TOURNAMENTS(Region.EU), locale)}?${PAGINATION.PARAM}=${page}`,
    );
  }
  return renderTournaments(region, locale, page);
}

export default withDictionaries(
  "[locale]/(site)/[region]/tournaments/page/[n]",
  Page,
);
