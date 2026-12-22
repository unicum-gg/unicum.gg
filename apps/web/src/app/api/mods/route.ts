import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { getTranslation } from "@/lib/translations.server";
import { hubPageUrl, PACK_HUB_ID } from "@/services/mod/catalog";
import { getModVersions, publishedMods } from "@/services/mod/versions";
import { contentLanguage, interfaceLanguage } from "@/services/openapi/locale";
import { jsonResponse } from "@/services/openapi/json-response";
import { measured } from "@/services/perf";
import { ModsResponse } from "./schema.api";

// The versions are cached in the services (five minutes for the release, an
// hour for the hub), so a request costs a read of those and the dictionary.
export const dynamic = "force-dynamic";

const absolute = (path: string) => `${APP.URL}${path}`;

/**
 * Mods
 * @description The World of Tanks mods unicum.gg ships: what each one does, its screenshots, its archive in the newest release and what Wargaming's hub serves. Only the mods offered today are listed, the same ones the site's catalogue shows.
 * @queryParams modsQuery
 * @response ModsResponse
 * @tag System
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /mods", () => GET__perf(...args));
}
async function GET__perf(req: Request) {
  const served = interfaceLanguage(req);
  const [versions, { t }, { t: tCatalogue }] = await Promise.all([
    getModVersions(),
    getTranslation("app/mods/detail/page", served),
    getTranslation("app/mods/page", served),
  ]);
  const block = (key: string, entry: string) => t(`${key}.${entry}`, { name: APP.NAME });

  return jsonResponse(
    ModsResponse,
    {
      latest: versions.latest,
      url: absolute(ROUTES.MODS),
      source: APP.EXTERNAL.MOD_SOURCE,
      pack: {
        intro: tCatalogue("mods-intro", { name: APP.NAME }),
        archive: versions.archive,
        hub: { id: PACK_HUB_ID, url: hubPageUrl(PACK_HUB_ID), version: versions.hub },
      },
      mods: publishedMods(versions).map((mod) => ({
        key: mod.key,
        title: mod.title,
        url: absolute(ROUTES.MOD(mod.key)),
        tagline: block(mod.key, "tagline"),
        features: mod.features.map((feature) => block(mod.key, feature)),
        cover: mod.cover ? absolute(mod.cover.src) : null,
        screenshots: mod.screenshots.map((shot) => ({
          url: absolute(shot.src),
          caption: block(mod.key, shot.caption),
          width: shot.width,
          height: shot.height,
        })),
        archive: versions.archives?.[mod.key] ?? null,
        hub: {
          id: mod.hub,
          url: hubPageUrl(mod.hub),
          version: versions.mods?.[mod.key]?.version ?? null,
        },
      })),
    },
    contentLanguage(served, { headers: { "Cache-Control": "public, max-age=300" } }),
  );
}
