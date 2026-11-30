import Image from "next/image";
import { BoardUpdated } from "@/components/board-updated";
import { ClanLanguageSelect } from "@/components/clans/list/language-select";
import {
  ClanFinderBoard,
  type FinderClanRow,
} from "@/components/clans/finder/board";
import { Interpolate } from "@/components/interpolate";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelSeparator,
  PanelTitle,
} from "@/components/panel";
import { RecruitmentMethod } from "@/components/recruitment/method";
import { RecruitmentCrossLink } from "@/components/recruitment/cross-link";
import ROUTES from "@/constants/routes";
import { numberFormat } from "@/lib/format";
import { languageDisplayName } from "@/lib/language-name";
import { getTranslation } from "@/lib/translations.server";
import { buildSafe, unicum } from "@/services/sdk";
import {
  CLAN_FINDER_LISTED_MIN_ACTIVE,
  DEFAULT_RATING_METRIC,
  languageToCountryCode,
} from "@unicum.gg/shared";
import { Region, REGION_EMOJI, REGION_LABEL } from "@unicum.gg/wargaming";

const LIMIT = 500;
const EMPTY = { player: null, results: [], languages: [], total: 0, computed_at: null };

/**
 * Shared body of the clan finder: `/clans/finder` (the EU shortcut),
 * `/{region}/clans/finder` and their per-language views.
 *
 * The prerendered list is the general one, clans with room ranked by their
 * active members' median rating, which is what a search engine and a reader
 * with no account see. Ranking it for one player happens in the browser
 * (`ClanFinderBoard`), so the page stays one static page per language.
 */
export async function ClanFinderView({
  region,
  language,
  locale,
}: {
  region: Region;
  language: string | null;
  locale: string;
}) {
  const { t } = await getTranslation("components/clans/finder/view", locale);
  const data = await buildSafe(
    () =>
      unicum.region(region).clans.finder({
        metric: DEFAULT_RATING_METRIC,
        limit: LIMIT,
        ...(language ? { lang: language } : {}),
      }),
    EMPTY,
  );
  const rows = data.results as unknown as FinderClanRow[];
  const num = numberFormat(locale);
  const langName = language ? languageDisplayName(language, locale) : null;
  const langCountry = language ? languageToCountryCode(language, region) : null;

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
            <Interpolate
              template={t(language ? "heading.language" : "heading.plain", {
                language: langName ?? "",
              })}
              wrap={{
                accent: (text) => <span className="text-brand">{text}</span>,
              }}
            />
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground">
            {t(language ? "intro.language" : "intro.all", {
              region: REGION_LABEL[region],
              language: langName ?? "",
            })}
          </p>
          <BoardUpdated at={data.computed_at} />
        </PanelContent>
      </Panel>

      <PanelSeparator />

      <Panel>
        <PanelHeader className="flex flex-wrap items-center justify-between gap-3">
          <PanelTitle>
            {t(language ? "board.language" : "board.all", {
              count: num.format(data.total),
              language: langName ?? "",
            })}
          </PanelTitle>
          <ClanLanguageSelect
            available={data.languages.map((l) => ({
              code: l.code,
              clansCount: l.total,
            }))}
            active={language}
            region={region}
            finder
          />
        </PanelHeader>
        <PanelContent className="p-0">
          <ClanFinderBoard
            region={region}
            initial={rows}
            initialMetric={DEFAULT_RATING_METRIC}
            language={language}
          />
        </PanelContent>
      </Panel>

      <PanelSeparator />

      <RecruitmentMethod
        locale={locale}
        listed={t("method.listed", {
          active: num.format(CLAN_FINDER_LISTED_MIN_ACTIVE),
        })}
      />

      <PanelSeparator />

      <RecruitmentCrossLink
        locale={locale}
        href={
          language
            ? ROUTES.PLAYERS_CLANLESS_BY_LANGUAGE(region, language)
            : ROUTES.PLAYERS_CLANLESS(region)
        }
        side="clan"
      />
    </div>
  );
}
