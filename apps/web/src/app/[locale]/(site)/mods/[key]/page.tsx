import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { SoftwareApplication, WithContext } from "schema-dts";
import {
  CheckCircleIcon,
  DownloadSimpleIcon,
  GithubLogoIcon,
  PuzzlePieceIcon,
} from "@phosphor-icons/react/dist/ssr";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import Link from "@/components/link";
import { JsonLd } from "@/components/json-ld";
import { ModGallery } from "@/components/mods/gallery";
import { withDictionaries } from "@/components/dictionaries";
import { Panel, PanelContent, PanelHeader, PanelSeparator, PanelTitle } from "@/components/panel";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { getTranslation } from "@/lib/translations.server";
import { breadcrumbSchema } from "@/lib/schema-org";
import { styles } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { hubPageUrl, isModKey, modEntry, type ModEntry } from "@/services/mod/catalog";
import { getModVersions, isOffered, modArchiveUrl, type ModVersions } from "@/services/mod/versions";

type Params = Promise<{ locale: string; key: string }>;

/**
 * The mod a URL names, or a 404: an unknown key, and a mod whose hub page has
 * nothing approved yet, which is not offered anywhere until it has.
 */
async function loadMod(
  key: string,
): Promise<{ mod: ModEntry; versions: ModVersions; hub: string | null; onHub: boolean }> {
  if (!isModKey(key)) notFound();
  const versions = await getModVersions();
  const mod = modEntry(key);
  if (!isOffered(mod, versions)) notFound();
  const state = versions.mods?.[key];
  return { mod, versions, hub: state?.version ?? null, onHub: Boolean(state?.listed) };
}

const fullName = (mod: ModEntry) => `${APP.NAME} ${mod.title}`;

/** The title with its last word in orange, the site's one-accent heading. */
function accentTitle(title: string) {
  const cut = title.lastIndexOf(" ");
  if (cut < 0) return <span className="text-fd-primary">{title}</span>;
  return (
    <>
      {title.slice(0, cut)} <span className="text-fd-primary">{title.slice(cut + 1)}</span>
    </>
  );
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, key } = await params;
  const { mod } = await loadMod(key);
  const { t } = await getTranslation("app/mods/detail/page", locale);
  return constructMetadata({
    locale,
    title: t("meta-title", { mod: mod.title }),
    description: t(`${mod.key}.description`, { name: APP.NAME }),
    ogTitle: mod.title,
    ogSubtitle: t(`${mod.key}.tagline`),
    canonical: ROUTES.MOD(mod.key),
  });
}

function softwareSchema(mod: ModEntry, description: string, downloadUrl: string): WithContext<SoftwareApplication> {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: fullName(mod),
    applicationCategory: "GameApplication",
    operatingSystem: "Windows",
    url: `${APP.URL}${ROUTES.MOD(mod.key)}`,
    downloadUrl,
    description,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author: { "@type": "Organization", name: APP.NAME, url: APP.URL },
  };
}

async function ModDetailPage({ params }: { params: Params }) {
  const { locale, key } = await params;
  const { mod, versions, hub, onHub } = await loadMod(key);
  const archive = versions.archives?.[mod.key] ?? null;
  const { t } = await getTranslation("app/mods/detail/page", locale);
  const block = (entry: string) => t(`${mod.key}.${entry}`, { name: APP.NAME });

  return (
    <div className="mx-auto w-full max-w-7xl">
      <JsonLd data={softwareSchema(mod, block("description"), onHub || !archive ? hubPageUrl(mod.hub) : modArchiveUrl(archive))} />
      <JsonLd
        data={breadcrumbSchema([
          { name: APP.NAME, url: APP.URL },
          { name: t("all-mods"), url: `${APP.URL}${ROUTES.MODS}` },
          { name: mod.title, url: `${APP.URL}${ROUTES.MOD(mod.key)}` },
        ])}
      />

      <Panel>
        <PanelContent className="px-4 py-12 text-center">
          <div className="mb-2 flex items-center justify-center gap-1.5 text-sm uppercase tracking-wide text-fd-muted-foreground">
            <PuzzlePieceIcon weight="fill" className="size-4 text-fd-primary" />
            {t("eyebrow")}
          </div>
          <h1 className="mx-auto max-w-4xl font-heading text-4xl font-bold tracking-tight text-balance md:text-5xl">
            {accentTitle(mod.title)}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground">{block("tagline")}</p>
          <div className="mt-6 flex flex-col items-center gap-2">
            {/* Like the pack: one button, and it downloads this mod's own
                archive from the newest release, the hub named below for whoever
                wants the reviewed build. Without an archive in the release
                (one cut before the split) the hub is the only place it is. */}
            <a
              href={archive ? modArchiveUrl(archive) : hubPageUrl(mod.hub)}
              {...(archive ? {} : { target: "_blank", rel: "noopener noreferrer" })}
              className={cn(buttonVariants({ variant: "primary" }), "h-10 gap-2 px-5 text-base")}
            >
              <DownloadSimpleIcon weight="bold" className="size-5" />
              {archive
                ? versions.latest
                  ? t("download-version", { version: versions.latest })
                  : t("download")
                : t("download-hub")}
            </a>
            {archive && <p className="text-xs text-fd-muted-foreground">{t("download-note", { name: APP.NAME })}</p>}
            {/* No hub line while the page waits on review (`beforeHub`): the
                hub answers nobody but its owner until then. */}
            {onHub && <p className="text-xs text-fd-muted-foreground">
              {archive ? (
                <a
                  href={hubPageUrl(mod.hub)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2 hover:text-fd-foreground"
                >
                  {hub ? t("hub-version", { version: hub }) : t("hub-also")}
                </a>
              ) : (
                hub && t("hub-version", { version: hub })
              )}
            </p>}
          </div>
        </PanelContent>
      </Panel>

      <PanelSeparator />

      <Panel>
        <PanelHeader>
          <PanelTitle>{t("features")}</PanelTitle>
        </PanelHeader>
        <PanelContent className="grid gap-px p-0 sm:grid-cols-2 lg:grid-cols-4">
          {mod.features.map((feature) => (
            <section key={feature} className="flex flex-col items-start gap-3 p-6 text-left">
              <CheckCircleIcon weight="duotone" className="size-8 text-fd-primary" />
              <p className={styles.mutedDescription}>{block(feature)}</p>
            </section>
          ))}
        </PanelContent>
      </Panel>

      {mod.screenshots.length > 0 && (
        <>
          <PanelSeparator />
          <Panel>
            <PanelHeader>
              <PanelTitle>{t("see-it-in-action")}</PanelTitle>
            </PanelHeader>
            <PanelContent>
              <ModGallery
                shots={mod.screenshots.map((shot) => ({ ...shot, caption: block(shot.caption) }))}
                labels={{ previous: t("previous"), next: t("next"), enlarge: t("enlarge") }}
              />
            </PanelContent>
          </Panel>
        </>
      )}

      <PanelSeparator />

      {/* Side by side, as the home page pairs its panels: neither says
          enough to hold a row of its own. */}
      <div className="grid lg:grid-cols-2 *:min-w-0">
        <Panel className="flex flex-col lg:border-r-0">
          <PanelHeader>
            <PanelTitle>{t("what-it-sends")}</PanelTitle>
          </PanelHeader>
          <PanelContent className="flex-1 space-y-3">
            <p className={styles.mutedDescription}>{block("sends")}</p>
            <p className={styles.mutedDescription}>{t("core-note", { name: APP.NAME })}</p>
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
        <Panel className="flex flex-col">
          <PanelHeader>
            <PanelTitle>{t("pack")}</PanelTitle>
          </PanelHeader>
          <PanelContent className="flex flex-1 flex-col items-start gap-4">
            <p className={styles.mutedDescription}>{t("in-the-pack", { name: APP.NAME })}</p>
            <Link href={ROUTES.MODS} className={cn(buttonVariants({ variant: "secondary" }), "gap-2")}>
              <PuzzlePieceIcon className="size-4" />
              {t("get-the-pack")}
            </Link>
          </PanelContent>
        </Panel>
      </div>
    </div>
  );
}

// Rendered on first request and held for five minutes, like the catalogue:
// its download is the newest release's own archive, which the Discord
// announcement sends players to. Keep equal to `MOD_PAGES_REVALIDATE_SECONDS`
// (`@unicum.gg/shared`); a literal because Next reads segment config statically.
export const dynamic = "force-static";
export const revalidate = 300;

export default withDictionaries("[locale]/(site)/mods/[key]", ModDetailPage);
