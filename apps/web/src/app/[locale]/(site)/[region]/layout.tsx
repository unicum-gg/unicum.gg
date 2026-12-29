import type { ReactNode } from "react";
import { isRegion } from "@unicum.gg/wargaming";
import { RegionFirstPassNotice } from "@/components/region-first-pass";

/**
 * The chrome a realm carries above every one of its pages.
 *
 * It exists for one thing today, the first-pass notice, and it is a layout
 * rather than a line in each section because that is the difference between a
 * notice that stays true and one that is forgotten: a section added next month
 * inherits it, where thirty pages each remembering to render it is thirty
 * chances to miss one. Same reasoning as the proxy holding the capability
 * check rather than eighty-five route handlers.
 *
 * It cannot live in `SiteChrome` beside the top bar, which is where it visually
 * belongs: that is rendered by the `(site)` layout, ABOVE this segment, and a
 * parent layout cannot read its child's params, which is the same constraint
 * that put `withDictionaries` on each page rather than a locale scope on the
 * root. So it sits here, directly above the page body, which is the same strip
 * to a reader.
 *
 * Renders nothing at all on a realm that is not on a first pass, and makes no
 * request there, so the three realms with a key of their own pay nothing for
 * it: no fetch, no markup, one boolean read from a record.
 */
export default async function RegionLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ locale: string; region: string }>;
}>) {
  const { locale, region } = await params;
  // Not a 404: an unserved region is already answered by the proxy, and a
  // layout that threw here would take down the page's own not-found with it.
  if (!isRegion(region)) return children;
  return (
    <>
      <RegionFirstPassNotice region={region} locale={locale} />
      {children}
    </>
  );
}
