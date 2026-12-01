import "server-only";
import type { Metadata } from "next";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { getTranslation } from "@/lib/translations.server";
import type { Region } from "@unicum.gg/wargaming";

/**
 * The home page's metadata, for one region's home.
 *
 * It used to be the locale layout's own, inherited by every page that declares
 * none, and that inheritance is the reason it moved: the 404 and every entity
 * whose `generateMetadata` gives up (a tournament that does not exist) went out
 * with a canonical and 36 `hreflang` alternates naming the home page, which
 * asks Google to treat each of them as a duplicate of it. The NA and Asia homes
 * declared the EU home as their canonical for the same reason.
 */
export async function homeMetadata(
  region: Region,
  locale: string,
): Promise<Metadata> {
  const { t } = await getTranslation("app/layout", locale);
  return constructMetadata({
    locale,
    title: t("title"),
    description: t("description"),
    // The home's social card, the one the locale layout draws for the pages
    // that declare none.
    ogTitle: t("og-title"),
    ogSubtitle: t("og-subtitle"),
    canonical: ROUTES.HOME(region),
  });
}
