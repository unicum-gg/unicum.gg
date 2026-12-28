import Image from "next/image";
import { BoardUpdated } from "@/components/board-updated";
import { TopClansIntro } from "@/components/clans/list/intro";
import { StrongholdTierTabs } from "@/components/clans/list/stronghold/tier-tabs";
import { TopClansPanel } from "@/components/clans/list/top-clans-panel";
import { LeaderboardTabs } from "@/components/leaderboard-tabs";
import {
  Panel,
  PanelContent,
  PanelSeparator,
} from "@/components/panel";
import {
  DEFAULT_RATING_METRIC,
  RatingMetric,
  languageToCountryCode,
} from "@unicum.gg/shared";
import { buildSafe, unicum } from "@/services/sdk";
import type { TopClanByLanguageResult } from "@/services/wargaming/wot/clans/top/by-language";
import {
  Region,
  REGION_EMOJI,
  REGION_LABEL,
} from "@unicum.gg/wargaming";
import { Interpolate } from "@/components/interpolate";
import { getTranslation } from "@/lib/translations.server";
import {
  LANGUAGE_PEOPLE_NAMESPACE,
  LanguagePeople,
  languagePeople,
} from "@/lib/language-people";
import { languageDisplayName } from "@/lib/language-name";

const LIMIT = 100;

/**
 * Shared body for both /clans (EU default) and /<region>/clans pages. Pass
 * `language: null` for the unfiltered landing and the language code for
 * /clans/lang/<language>. `strict` narrows to clans that declared ONLY
 * the requested language.
 *
 * The view renders ONE metric board, the default one, since the page is static
 * and the pick lives in a cookie no static render may read. A reader who picked
 * another metric has it fetched in the browser by `ClansBoardLive`.
 */
export async function ClansLandingView({
  region,
  language,
  locale,
  strict = false,
}: {
  region: Region;
  language: string | null;
  locale: string;
  strict?: boolean;
}) {
  const [{ t }, { t: tPeople }] = await Promise.all([
    getTranslation("components/clans/list/view", locale),
    getTranslation(LANGUAGE_PEOPLE_NAMESPACE, locale),
  ]);
  // The landing consumes its own public API through the SDK (see the players
  // landing for the same pattern).
  const api = unicum.region(region).clans;
  const topQuery = (metric: RatingMetric) => ({
    metric,
    limit: LIMIT,
    ...(language ? { lang: language } : { languages: "true" as const }),
    ...(strict ? { strict: "true" as const } : {}),
  });
  const EMPTY_TOP = { results: [], computed_at: null };
  // One board, where this fetched and rendered all five and let CSS show one.
  // Measured on the EU landing: 14,383 DOM nodes for a table of 100 rows,
  // against 3,197 once only the board being read is built.
  const [top, languageStats] = await Promise.all([
    buildSafe(() => api.top(topQuery(DEFAULT_RATING_METRIC)), EMPTY_TOP),
    buildSafe(() => api.languages(), { results: [] }),
  ]);
  const results = top.results as unknown as TopClanByLanguageResult[];
  const stats = languageStats.results;
  const langName = language ? languageDisplayName(language, locale) : null;
  const people = language
    ? languagePeople(tPeople, LanguagePeople.Clans, language, locale)
    : null;
  const langCountry = language ? languageToCountryCode(language, region) : null;
  const variant = language ? (strict ? "strict" : "language") : "all";

  return (
    <div className="mx-auto w-full max-w-7xl">
      <Panel>
        <PanelContent className="relative px-4 py-12 text-center">
          {language ? (
            <div className="mb-2 inline-flex items-center gap-2 text-sm uppercase tracking-wide text-fd-muted-foreground">
              {langCountry && (
                <Image
                  src={`/flags/m/${langCountry}.svg`}
                  alt=""
                  width={20}
                  height={15}
                  className="h-4 w-auto"
                />
              )}
              {langName} · {REGION_LABEL[region]}
            </div>
          ) : (
            <div className="mb-2 text-sm uppercase tracking-wide text-fd-muted-foreground">
              {REGION_EMOJI[region]} {REGION_LABEL[region]}
            </div>
          )}
          <h1 className="font-heading text-4xl font-bold tracking-tight md:text-5xl">
            {language ? (
              <Interpolate
                template={t("heading.language", {
                  language: langName ?? "",
                  clans: people ?? "",
                })}
                wrap={{
                  accent: (text) => (
                    <span className="text-brand">{text}</span>
                  ),
                }}
              />
            ) : (
              <Interpolate template={t("heading.plain")} wrap={{
                  accent: (text) => (
                    <span className="text-brand">{text}</span>
                  ),
                }} />
            )}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground">
            <TopClansIntro
              variant={variant}
              region={REGION_LABEL[region]}
              language={langName ?? ""}
            />
          </p>
          <div className="mt-6 flex flex-col items-center gap-3">
            <LeaderboardTabs
              locale={locale}
              current="clans"
              region={region}
              language={language}
              strict={strict}
            />
          </div>
          <BoardUpdated at={top.computed_at} />
        </PanelContent>
      </Panel>

      {!language && (
        <>
          <PanelSeparator />
          <StrongholdTierTabs region={region} />
        </>
      )}

      <PanelSeparator />

      <Panel>
        <TopClansPanel
          region={region}
          initial={results}
          initialMetric={DEFAULT_RATING_METRIC}
          title={{
            key: `board.${variant}`,
            language: langName ?? undefined,
            people: people ?? undefined,
          }}
          language={language}
          strict={strict}
          languageStats={stats}
        />
      </Panel>
    </div>
  );
}
