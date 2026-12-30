import { numberFormat } from "@/lib/format";
import { BoardUpdated } from "@/components/board-updated";
import { Interpolate } from "@/components/interpolate";
import { DateShape } from "@/lib/date-shapes";
import { LocalDate } from "@/components/local-date";
import PAGINATION from "@/constants/pagination";
import ROUTES from "@/constants/routes";
import { assertPageInRange } from "@/lib/pagination";
import { PaginationRelLinks } from "@/components/pagination-rel-links";
import { PlayerBoard } from "@/components/players/list/boards";
import { PlayerLanguageSelect } from "@/components/players/list/language-select";
import { PlayerStrictModeToggle } from "@/components/players/list/strict-mode-toggle";
import {
  TanksBoard,
  type TanksRow,
} from "@/components/players/list/tanks/board";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelSeparator,
  PanelTitle,
} from "@/components/panel";
import Image from "next/image";
import { buildSafe, unicum } from "@/services/sdk";
import { getTranslation } from "@/lib/translations.server";
import {
  LANGUAGE_PEOPLE_NAMESPACE,
  LanguagePeople,
  languagePeople,
} from "@/lib/language-people";
import { languageDisplayName } from "@/lib/language-name";
import { languageToCountryCode } from "@unicum.gg/shared";
import { Region, REGION_EMOJI, REGION_LABEL } from "@unicum.gg/wargaming";

// The full ranking is fetched once and paginated client-side (TablePager).
const LIMIT = 1000;

const EMPTY = {
  results: [],
  tiers: [],
  languages: [],
  coverage: {
    ranked: 0,
    tracked: 0,
    verified: 0,
    min_battles: 0,
    newest: null,
    oldest: null,
  },
};

/**
 * Shared body for the tanks board: `/players/tanks` (the EU shortcut),
 * `/{region}/players/tanks`, their `/page/[n]` routes and their per-language
 * views. The marks board's shape, since it is the same kind of board: a
 * per-tier tally ranked by its total or by one tier. ISR-cached.
 */
export async function TanksLandingView({
  region,
  language,
  strict = false,
  locale,
  page,
}: {
  region: Region;
  language: string | null;
  strict?: boolean;
  locale: string;
  /**
   * The page of the ranking to render, from the `/page/[n]` route the proxy
   * sends `?page=` to. Absent on the per-language views, which have no such
   * route, so their board keeps its buttons.
   */
  page?: number;
}) {
  const [{ t }, { t: tPeople }] = await Promise.all([
    getTranslation("components/players/list/tanks/view", locale),
    getTranslation(LANGUAGE_PEOPLE_NAMESPACE, locale),
  ]);

  const { results, tiers, languages, coverage } = await buildSafe(
    () =>
      unicum.region(region).players.tanks({
        limit: LIMIT,
        ...(language ? { lang: language } : {}),
        ...(strict ? { strict: "true" as const } : {}),
      }),
    EMPTY,
  );
  const rows = results as unknown as TanksRow[];

  assertPageInRange(page, rows.length, PAGINATION.SIZE.LEADERBOARD);

  const num = numberFormat(locale);
  const filterCounts = language
    ? languages.find((l) => l.code === language)
    : null;
  const langName = language ? languageDisplayName(language, locale) : null;
  const people = language
    ? languagePeople(tPeople, LanguagePeople.Players, language, locale)
    : null;
  const langCountry = language ? languageToCountryCode(language, region) : null;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <PaginationRelLinks
        path={ROUTES.PLAYERS_TANKS(region)}
        page={page}
        total={rows.length}
        size={PAGINATION.SIZE.LEADERBOARD}
        locale={locale}
      />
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
                players: people ?? "",
              })}
              wrap={{
                accent: (text) => <span className="text-brand">{text}</span>,
              }}
            />
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground">
            {t(
              language ? (strict ? "intro.strict" : "intro.language") : "intro.all",
              {
                region: REGION_LABEL[region],
                language: langName ?? "",
                battles: num.format(coverage.min_battles),
              },
            )}
          </p>
          <BoardUpdated at={coverage.newest} />
        </PanelContent>
      </Panel>

      <PanelSeparator />

      <Panel>
        <PanelHeader className="flex flex-wrap items-center justify-between gap-3">
          <PanelTitle>
            {t(
              language ? (strict ? "board.strict" : "board.language") : "board.all",
              {
                count: num.format(rows.length),
                language: langName ?? "",
                players: people ?? "",
              },
            )}
          </PanelTitle>
          <div className="flex flex-wrap items-center gap-2">
            <PlayerLanguageSelect
              available={languages.map((l) => ({
                code: l.code,
                playersCount: l.total,
              }))}
              active={language}
              region={region}
              board={PlayerBoard.Tanks}
              strict={strict}
            />
            {language && filterCounts && (
              <PlayerStrictModeToggle
                locale={locale}
                region={region}
                language={language}
                board={PlayerBoard.Tanks}
                strict={strict}
                total={filterCounts.total}
                strictCount={filterCounts.strict}
              />
            )}
          </div>
        </PanelHeader>
        <PanelContent className="p-0">
          <TanksBoard
            region={region}
            initialResults={rows}
            tiers={tiers as number[]}
            language={language}
            strict={strict}
            page={page}
          />
        </PanelContent>
      </Panel>

      <PanelSeparator />

      {/* What the ranking counts and what it cannot see, said rather than
          implied: "played" includes tanks sold since, and what an account
          holds today is only known for the accounts with a verified garage. */}
      <Panel>
        <PanelHeader>
          <PanelTitle>{t("coverage.title")}</PanelTitle>
        </PanelHeader>
        <PanelContent className="space-y-3 text-sm text-fd-muted-foreground">
          <p>
            {t("coverage.body", {
              ranked: num.format(coverage.ranked),
              tracked: num.format(coverage.tracked),
            })}
          </p>
          <p>
            {t("coverage.garage", { verified: num.format(coverage.verified) })}
          </p>
          {coverage.oldest && coverage.newest && (
            <p>
              <Interpolate
                template={t("coverage.freshness")}
                values={{
                  oldest: (
                    <LocalDate date={coverage.oldest} shape={DateShape.Day} />
                  ),
                  newest: (
                    <LocalDate date={coverage.newest} shape={DateShape.Day} />
                  ),
                }}
              />
            </p>
          )}
        </PanelContent>
      </Panel>
    </div>
  );
}
