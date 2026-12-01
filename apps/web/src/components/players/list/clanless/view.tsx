import Image from "next/image";
import { BoardUpdated } from "@/components/board-updated";
import { PlayerLanguageSelect } from "@/components/players/list/language-select";
import { PlayerBoard } from "@/components/players/list/boards";
import {
  ClanlessBoard,
  type ClanlessRow,
} from "@/components/players/list/clanless/board";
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
  CLANLESS_MIN_BATTLES,
  CLANLESS_MIN_BATTLES_30D,
  CLANLESS_RECENT_LEFT_DAYS,
  DEFAULT_RATING_METRIC,
  languageToCountryCode,
} from "@unicum.gg/shared";
import { Region, REGION_EMOJI, REGION_LABEL } from "@unicum.gg/wargaming";

const LIMIT = 500;
const EMPTY = { clan: null, results: [], languages: [], total: 0, computed_at: null };

/**
 * Shared body of the clanless board: `/players/clanless` (the EU shortcut),
 * `/{region}/players/clanless` and their per-language views.
 *
 * The prerendered list is the general one, active players with no clan ranked
 * by rating. Ranking it for one clan happens in the browser (`ClanlessBoard`),
 * so the page stays one static page per language.
 */
export async function ClanlessView({
  region,
  language,
  locale,
}: {
  region: Region;
  language: string | null;
  locale: string;
}) {
  const { t } = await getTranslation("components/players/list/clanless/view", locale);
  const data = await buildSafe(
    () =>
      unicum.region(region).players.clanless({
        metric: DEFAULT_RATING_METRIC,
        limit: LIMIT,
        ...(language ? { lang: language } : {}),
      }),
    EMPTY,
  );
  const rows = data.results as unknown as ClanlessRow[];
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
          <PlayerLanguageSelect
            available={data.languages.map((l) => ({
              code: l.code,
              playersCount: l.total,
            }))}
            active={language}
            region={region}
            board={PlayerBoard.Clanless}
          />
        </PanelHeader>
        <PanelContent className="p-0">
          <ClanlessBoard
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
          battles: num.format(CLANLESS_MIN_BATTLES),
          recent: num.format(CLANLESS_MIN_BATTLES_30D),
          left: num.format(CLANLESS_RECENT_LEFT_DAYS),
        })}
      />

      <PanelSeparator />

      <RecruitmentCrossLink
        locale={locale}
        href={
          language
            ? ROUTES.CLANS_FINDER_BY_LANGUAGE(region, language)
            : ROUTES.CLANS_FINDER(region)
        }
        side="player"
      />
    </div>
  );
}
