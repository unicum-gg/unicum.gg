import type { Metadata } from "next";
import Image from "next/image";
import type { SoftwareApplication, WithContext } from "schema-dts";
import {
  CrosshairIcon,
  DownloadSimpleIcon,
  GithubLogoIcon,
  PuzzlePieceIcon,
  TrophyIcon,
  TwitchLogoIcon,
  WarehouseIcon,
} from "@phosphor-icons/react/dist/ssr";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import { JsonLd } from "@/components/json-ld";
import { ModGallery } from "@/components/mods/gallery";
import { withDictionaries } from "@/components/dictionaries";
import { ModUsagePanel } from "@/components/usage/mod-usage-panel";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelSeparator,
  PanelTitle,
} from "@/components/panel";
import Link from "@/components/link";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { getTranslation } from "@/lib/translations.server";
import { modCardPicture } from "@/services/mod/catalog";
import { getModVersions, modArchiveUrl, publishedMods } from "@/services/mod/versions";
import { breadcrumbSchema, faqSchema } from "@/lib/schema-org";
import { styles } from "@/lib/styles";
import { cn } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  const { t } = await getTranslation("app/mods/page", locale);
  return constructMetadata({
    locale,
    title: t("title"),
    description: t("description", { name: APP.NAME }),
    ogTitle: t("og-title"),
    ogSubtitle: t("og-subtitle"),
    canonical: ROUTES.MODS,
  });
}

function softwareSchema(description: string): WithContext<SoftwareApplication> {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: `${APP.NAME} mod`,
    applicationCategory: "GameApplication",
    operatingSystem: "Windows",
    url: `${APP.URL}${ROUTES.MODS}`,
    downloadUrl: APP.EXTERNAL.MOD_DOWNLOAD,
    description,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author: { "@type": "Organization", name: APP.NAME, url: APP.URL },
  };
}

const FEATURES = [
  { Icon: CrosshairIcon, title: "in-battle", text: "in-battle-text" },
  { Icon: TrophyIcon, title: "battle-results", text: "battle-results-text" },
  { Icon: WarehouseIcon, title: "in-the-garage", text: "in-the-garage-text" },
  { Icon: TwitchLogoIcon, title: "twitch", text: "twitch-text" },
];

// The listing's own visuals (tools/visuals in the mod repository). The garage
// is a capture of the client, so it leads; the battle screens are drawn from
// the mod's badges, flags and styles, with invented players. Each caption is
// also the image's alt text.
const SCREENSHOTS = [
  { src: "/mod/1-garage.jpg", caption: "screenshot-garage" },
  { src: "/mod/3-battle-players.jpg", caption: "screenshot-battle-players" },
  { src: "/mod/4-battle-markers.jpg", caption: "screenshot-battle-markers" },
  { src: "/mod/5-battle-twitch-chat.jpg", caption: "screenshot-twitch-chat" },
  { src: "/mod/2-garage-cards.jpg", caption: "screenshot-garage-cards" },
];

const FAQ = ["allowed", "ratings", "servers", "free", "hide"];

const INSTALL_STEPS = ["install-step-1", "install-step-2"];

// The one other mod the steps name. Its name is a proper noun that no
// language translates, so it is data beside its link, like APP.NAME, rather
// than a key every locale would have to copy unchanged.
const SETTINGS_MOD = { name: "modsSettingsApi", url: APP.EXTERNAL.MODS_SETTINGS_API };

const DATA = ["data-ratings", "data-linking", "data-loadouts", "data-twitch"];

async function ModPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { t } = await getTranslation("app/mods/page", locale);
  const { t: tMods } = await getTranslation("app/mods/detail/page", locale);
  // Cached for an hour and failing to nulls, so the hero renders whatever
  // these answer; the page never waits on GitHub or on the hub to be useful.
  const versions = await getModVersions();
  const mods = publishedMods(versions);
  const faq = FAQ.map((key) => ({
    key,
    question: t(`faq-${key}-question`, { name: APP.NAME }),
    answer: t(`faq-${key}-answer`, { name: APP.NAME }),
  }));

  return (
    <div className="mx-auto w-full max-w-7xl">
      <JsonLd data={softwareSchema(t("description", { name: APP.NAME }))} />
      <JsonLd data={faqSchema(faq)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: APP.NAME, url: APP.URL },
          { name: t("eyebrow"), url: `${APP.URL}${ROUTES.MODS}` },
        ])}
      />

      <Panel>
        <PanelContent className="px-4 py-12 text-center">
          <div className="mb-2 inline-flex items-center gap-1.5 text-sm uppercase tracking-wide text-fd-muted-foreground">
            <PuzzlePieceIcon weight="fill" className="size-4 text-fd-primary" />
            {t("eyebrow")}
          </div>
          <h1 className="mx-auto max-w-4xl font-heading text-4xl font-bold tracking-tight text-balance md:text-5xl">
            {t("hero")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground">
            {t("subtitle", { name: APP.NAME })}
          </p>
          <div className="mt-6 flex flex-col items-center gap-2">
            {/* One button, and it downloads. Two of them asked a player to
                choose a host before they could have the mod, which is not a
                question they came with: the archive is the same either way,
                and the only difference is how recent it is. So the button
                hands over the newest build and the line below names the hub
                for whoever wants the reviewed one. */}
            <a
              href={modArchiveUrl(versions.archive)}
              className={cn(
                buttonVariants({ variant: "primary" }),
                "h-10 gap-2 px-5 text-base",
              )}
            >
              <DownloadSimpleIcon weight="bold" className="size-5" />
              {versions.latest
                ? t("download-version", { version: versions.latest })
                : t("download")}
            </a>
            <p className="text-xs text-fd-muted-foreground">
              {/* The game version is deliberately absent: Wargaming ships
                  micropatches (2.4.0.1 a day after 2.4.0.0) and our own API
                  disagrees with itself on which is current. The MOD's version
                  is ours and is read from the release, so it can be named. */}
              {t("download-note")}
            </p>
            <p className="text-xs text-fd-muted-foreground">
              <a
                href={APP.EXTERNAL.MOD_DOWNLOAD}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-fd-foreground"
              >
                {t("download-hub")}
              </a>
              {/* Only when the hub is behind, which is most of the time just
                  after a release and never worth saying otherwise. */}
              {versions.hub && versions.hub !== versions.latest
                ? `, ${t("download-hub-behind", { version: versions.hub })}`
                : null}
            </p>
          </div>
        </PanelContent>
      </Panel>

      {/* Only the mods Wargaming has approved on the hub: see `catalog.ts`. */}
      {mods.length > 0 && (
        <>
          <PanelSeparator />
          <Panel>
            <PanelHeader>
              <PanelTitle>{t("mods")}</PanelTitle>
            </PanelHeader>
            <PanelContent className="space-y-4">
              <p className={styles.mutedDescription}>
                {t("mods-intro", { name: APP.NAME })}
              </p>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {mods.map((mod) => {
                  // The version its page hands over: the release's own build
                  // when the release carries an archive for it, the hub's
                  // approved one otherwise. Reading the hub alone left a mod
                  // offered before its approval (`beforeHub`) with no version.
                  const version = versions.archives?.[mod.key]
                    ? versions.latest
                    : versions.mods?.[mod.key]?.version;
                  const picture = modCardPicture(mod);
                  return (
                    <li key={mod.key}>
                      <Link
                        href={ROUTES.MOD(mod.key)}
                        className="group flex h-full flex-col overflow-hidden rounded-xl border border-fd-border bg-fd-card transition-colors hover:border-brand"
                      >
                        {picture && (
                          <div className="relative aspect-video w-full overflow-hidden bg-fd-muted">
                            <Image
                              src={picture.src}
                              alt={mod.title}
                              fill
                              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                              className="object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                        )}
                        <div className="flex flex-1 flex-col gap-1 p-4">
                          <div className="font-heading font-semibold leading-tight text-fd-foreground group-hover:text-brand">
                            {mod.title}
                          </div>
                          <p className="text-sm text-fd-muted-foreground">
                            {tMods(`${mod.key}.tagline`)}
                          </p>
                          {version && (
                            <div className="mt-auto pt-2 text-xs text-fd-muted-foreground">
                              {t("mod-version", { version })}
                            </div>
                          )}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </PanelContent>
          </Panel>
        </>
      )}

      <PanelSeparator />

      <Panel>
        <PanelHeader>
          <PanelTitle>{t("features")}</PanelTitle>
        </PanelHeader>
        <PanelContent className="grid gap-px p-0 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ Icon, title, text }) => (
            <section key={title} className="flex flex-col items-start gap-3 p-6 text-left">
              <Icon weight="duotone" className="size-8 text-fd-primary" />
              <h2 className="font-semibold">{t(title)}</h2>
              <p className={styles.mutedDescription}>{t(text)}</p>
            </section>
          ))}
        </PanelContent>
      </Panel>

      <ModUsagePanel locale={locale} />

      <PanelSeparator />

      <Panel>
        <PanelHeader>
          <PanelTitle>{t("see-it-in-action")}</PanelTitle>
        </PanelHeader>
        <PanelContent>
          <ModGallery
            shots={SCREENSHOTS.map(({ src, caption }) => ({ src, width: 1920, height: 1080, caption: t(caption) }))}
            labels={{ previous: t("previous"), next: t("next"), enlarge: t("enlarge") }}
          />
        </PanelContent>
      </Panel>

      <PanelSeparator />

      {/* Side by side, as the home page pairs its panels. */}
      <div className="grid lg:grid-cols-2 *:min-w-0">
        <Panel className="flex flex-col lg:border-r-0">
          <PanelHeader>
            <PanelTitle>{t("installation")}</PanelTitle>
          </PanelHeader>
          <PanelContent className="flex-1 space-y-3">
            <ol className="list-decimal space-y-2 ps-5">
              {INSTALL_STEPS.map((step) => (
                <li key={step} className={styles.mutedDescription}>
                  {t(step)}
                </li>
              ))}
            </ol>
            <p className={styles.mutedDescription}>{t("install-included")}</p>
            <p className={styles.mutedDescription}>
              {t("install-optional")}:{" "}
              <a
                href={SETTINGS_MOD.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-fd-foreground"
              >
                {SETTINGS_MOD.name}
              </a>{" "}
              {t("install-optional-settings")}
            </p>
          </PanelContent>
        </Panel>

        <Panel className="flex flex-col">
          <PanelHeader>
            <PanelTitle>{t("what-it-sends")}</PanelTitle>
          </PanelHeader>
          <PanelContent className="flex-1 space-y-3">
            <ul className="list-disc space-y-2 ps-5">
              {DATA.map((item) => (
                <li key={item} className={styles.mutedDescription}>
                  {t(item, { name: APP.NAME })}
                </li>
              ))}
            </ul>
            <a
              href={APP.EXTERNAL.MOD_SOURCE}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-fd-muted-foreground underline-offset-2 hover:underline"
            >
              <GithubLogoIcon className="size-4" />
              {t("source-code")}
            </a>
          </PanelContent>
        </Panel>
      </div>

      <PanelSeparator />

      <Panel>
        <PanelHeader>
          <PanelTitle>{t("faq")}</PanelTitle>
        </PanelHeader>
        <PanelContent className="grid gap-6 md:grid-cols-2">
          {faq.map(({ key, question, answer }) => (
            <section key={key} className="space-y-2">
              <h3 className="font-semibold">{question}</h3>
              <p className={styles.mutedDescription}>{answer}</p>
            </section>
          ))}
        </PanelContent>
      </Panel>
    </div>
  );
}

// Prerendered and refreshed in the background: the usage panel reads live
// figures through the SDK, and without a window the page would hold the ones
// from the build until the next deploy. Five minutes rather than an hour
// because the Discord announcement of a release links here, and must not land
// on the previous version: keep equal to `MOD_PAGES_REVALIDATE_SECONDS`
// (`@unicum.gg/shared`), which the announcer waits out. A literal because Next
// reads segment config statically.
export const dynamic = "force-static";
export const revalidate = 300;

export default withDictionaries("[locale]/(site)/mods", ModPage);
