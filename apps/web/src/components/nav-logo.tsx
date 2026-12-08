"use client";

import { useTranslation } from "@/hooks/use-translation";
import { BrandMark } from "@/components/brand-mark";
import Link from "@/components/link";
import type { ComponentProps } from "react";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { useRegion } from "@/hooks/use-region";

/**
 * Client-side navbar logo. The previous server-rendered `nav.url` was
 * frozen at the initial SSR (root layout doesn't re-execute on soft-nav),
 * so navigating from /asia/... to /eu/... left the logo pointing at /asia
 * and a click on it bounced the user back to the old region. Computing
 * the region client-side keeps it always aligned with the URL and cookie.
 *
 * Passed to fumadocs as `nav.title` (which accepts an FC of anchor
 * props), so fumadocs gives us its outer anchor props that we forward to
 * Next's Link. We override `href` with our region-aware value.
 */
export function NavLogo(props: ComponentProps<"a">) {
  const { t } = useTranslation("components/nav-logo");
  const { region } = useRegion();
  return (
    // On intent. The logo is on every page and is reached for deliberately
    // or not at all, so Next's viewport prefetch bought the home page of the
    // reader's language on every single view, and only English is prerendered.
    <Link {...props} href={ROUTES.HOME(region)} prefetch="intent">
      <BrandMark label={t("logo", { app: APP.NAME })} />
      {APP.NAME}
    </Link>
  );
}
