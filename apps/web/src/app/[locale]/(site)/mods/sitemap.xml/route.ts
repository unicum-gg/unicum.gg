import { generateSitemapXml } from "@onruntime/next-sitemap";
import ROUTES from "@/constants/routes";
import { createLocalizedSitemapEntry } from "@/services/sitemap";
import { getModVersions, publishedMods } from "@/services/mod/versions";

export const dynamic = "force-static";
export const revalidate = 3600;

/**
 * Each mod's page. `/mods` itself is a section and is in the section sitemap;
 * a mod is only listed once its hub page has an approved version, the same
 * rule that decides whether its page exists at all.
 */
export async function GET() {
  const mods = publishedMods(await getModVersions());
  const entries = mods.map((mod) => createLocalizedSitemapEntry(ROUTES.MOD(mod.key)));
  return new Response(generateSitemapXml(entries), {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "s-maxage=3600, stale-while-revalidate",
    },
  });
}
