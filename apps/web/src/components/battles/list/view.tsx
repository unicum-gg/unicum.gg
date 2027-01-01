import {
  REGION_EMOJI,
  REGION_LABEL,
  type ServedRegion,
} from "@unicum.gg/wargaming";
import { BattleMode, LATEST_BATTLE_VERSION } from "@unicum.gg/shared";
import { Interpolate } from "@/components/interpolate";
import Link from "@/components/link";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelSeparator,
  PanelTitle,
} from "@/components/panel";
import ROUTES from "@/constants/routes";
import { getTranslation } from "@/lib/translations.server";
import { buildSafe, unicum } from "@/services/sdk";
import { UploadReplayButton } from "@/components/players/detail/battles/upload-replay";
import {
  BattlesCatalog,
  type BattlesCatalogPayload,
} from "./catalog";

/**
 * The page the catalogue opens on: random battles of the newest update, by
 * damage, which is what the client keeps as its defaults.
 *
 * Read here rather than at each caller so the page's metadata asks for exactly
 * the URL the list asks for, which is what makes the two share one request per
 * render (`services/sdk/loopback` caches on the call, not on the component).
 * Null for a read that failed, never an empty page: the difference decides
 * whether the address goes to the index.
 */
export async function loadBattlesOpening(
  region: ServedRegion | null,
  locale: string,
): Promise<BattlesCatalogPayload | null> {
  const opening = {
    facets: "true" as const,
    language: locale,
    mode: BattleMode.Random,
    version: LATEST_BATTLE_VERSION,
  };
  return buildSafe(
    () =>
      (region
        ? unicum.region(region).battles.list(opening)
        : unicum.battles(opening)
      ).then((r) => r as unknown as BattlesCatalogPayload),
    null,
  );
}

/**
 * The battles section: every battle whose replay was archived, shared by
 * players running the mod or uploaded as a file here.
 *
 * Shaped like the site's other catalogue pages (the listing hero, then the
 * list), and it names replays as much as battles, since that is the word a
 * player searching for one types.
 */
export async function BattlesView({
  region,
  locale,
}: {
  /**
   * The realm to narrow to, or null for every server at once.
   *
   * Null is this section's own address, which is the one place on the site
   * where the region-less URL is not Europe's. That is a consequence of what a
   * replay is rather than an oversight: a player board only compares within a
   * realm, so `/players` has to mean one, while a map, a vehicle and a damage
   * figure mean the same thing everywhere and a catalogue of recordings cut
   * four ways is three pages that look broken (3,777 recordings on Europe,
   * 1,679 on North America, 66 on Asia, none on China). The hero says which it
   * is showing rather than leaving a reader to infer it from the address.
   */
  region: ServedRegion | null;
  locale: string;
}) {
  const { t } = await getTranslation("app/battles/page", locale);
  const initial = await loadBattlesOpening(region, locale);

  return (
    <div className="mx-auto w-full max-w-7xl">
      {/* The site's listing hero, the one /maps, /tanks and /tournaments open
          with, so this section reads as a sibling rather than a design of its
          own. */}
      <Panel>
        <PanelContent className="px-4 py-12 text-center">
          <div className="mb-2 text-sm tracking-wide text-fd-muted-foreground uppercase">
            {region ? (
              <>
                {REGION_EMOJI[region]} {REGION_LABEL[region]}
              </>
            ) : (
              t("every-server")
            )}
          </div>
          <h1 className="font-heading text-4xl font-bold tracking-tight md:text-5xl">
            <Interpolate
              template={t("title")}
              values={{
                battles: <span className="text-brand">{t("title-battles")}</span>,
              }}
            />
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground">
            {region ? t("intro") : t("intro-all")}
          </p>
          <div className="mt-6 flex flex-col items-center gap-2">
            <UploadReplayButton prominent />
            {/* The other way in, for whoever would rather not upload by hand:
                the mod sends every battle as it ends. Said under the button,
                as the mod page says where else the mod can be had. */}
            <p className="text-xs text-fd-muted-foreground">
              <Interpolate
                template={t("upload-mod")}
                values={{
                  mod: (
                    <Link
                      href={ROUTES.MODS}
                      className="underline underline-offset-2 hover:text-fd-foreground"
                    >
                      {t("upload-mod-link")}
                    </Link>
                  ),
                }}
              />
            </p>
          </div>
        </PanelContent>
      </Panel>

      <PanelSeparator />

      <BattlesCatalog region={region} initial={initial} />

      <PanelSeparator />

      {/* What a reader looking for replays needs to know, in prose: where they
          come from, what a battle page holds, and how to add one's own. */}
      <Panel>
        <PanelHeader>
          <PanelTitle>{t("about-title")}</PanelTitle>
        </PanelHeader>
        <PanelContent className="flex max-w-3xl flex-col gap-3 text-sm text-fd-muted-foreground">
          <p>{t("about-sources")}</p>
          <p>{t("about-page")}</p>
          <p>
            <Interpolate
              template={t("about-share")}
              values={{
                mod: (
                  <Link href={ROUTES.MODS} className="text-brand hover:underline">
                    {t("about-share-mod")}
                  </Link>
                ),
              }}
            />
          </p>
        </PanelContent>
      </Panel>
    </div>
  );
}
