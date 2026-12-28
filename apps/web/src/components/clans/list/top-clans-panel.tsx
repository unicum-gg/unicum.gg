"use client";

import { useEffect, useRef } from "react";
import useSWR from "swr";
import { useLocale } from "@onruntime/translations/react";
import { Interpolate } from "@/components/interpolate";
import { PanelContent, PanelHeader, PanelTitle } from "@/components/panel";
import { PeriodInlineSelect } from "@/components/period-inline-select";
import { RatingMetricInlineSelect } from "@/components/rating-metric-inline-select";
import { SegmentedControl } from "@/components/segmented-control";
import { ClanLanguageSelect } from "@/components/clans/list/language-select";
import { TopClansBoard } from "@/components/clans/list/top-clans-board";
import ROUTES from "@/constants/routes";
import { Period, isPeriod, usePeriod } from "@/hooks/use-period";
import { usePaintedRatingMetric } from "@/hooks/use-rating-metric";
import { useTranslation } from "@/hooks/use-translation";
import { numberFormat } from "@/lib/format";
import { cn } from "@/lib/utils";
import { unicum } from "@/services/sdk";
import type { TopClanByLanguageResult } from "@/services/wargaming/wot/clans/top/by-language";
import type { RatingMetric } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

/** How deep the board goes, the page's own figure. */
const LIMIT = 100;

/** The windows a clan board ranks over: no 24h or 7d exists for clans. */
const BOARD_PERIODS = [Period.Overall, Period.Month] as const;

export type ClanLanguageCount = { code: string; total: number; strict: number };

/**
 * The clan leaderboard's panel: the title with the metric and the window it
 * ranks over, the language filter, and the one board being read.
 *
 * The page is static and prerendered on the default metric over the lifetime,
 * since the reader's metric and window both live in cookies no static render
 * may read. Anything else is fetched here through the SDK, which is one read of
 * a table the hourly cron materialises (`*_clan_ratings` for the lifetime,
 * `*_clan_month_ratings` for 30 days), so switching never navigates. The window
 * is the site's shared period cookie, as on `/players`, and `?period=` keeps a
 * link to it shareable.
 *
 * The language filter works on both windows: the chips and the Any/Strict
 * counts are those of the pool on screen, the lifetime ones arriving with the
 * page and the 30-day ones fetched beside its rows.
 */
export function TopClansPanel({
  region,
  initial,
  initialMetric,
  title,
  language,
  strict,
  languageStats,
}: {
  region: Region;
  /** The rows the page was built with: `initialMetric`'s, over the lifetime. */
  initial: TopClanByLanguageResult[];
  initialMetric: RatingMetric;
  /** The heading template's key in `components/clans/list/view`, and the
   * language's display name that fills it. */
  title: {
    key: "board.all" | "board.language" | "board.strict";
    language?: string;
    /** "French players", the board's subject (`languagePeople`). */
    people?: string;
  };
  language: string | null;
  strict: boolean;
  /** The lifetime pool's language counts, from the page. */
  languageStats: ClanLanguageCount[];
}) {
  const { locale } = useLocale();
  const { t } = useTranslation("components/clans/list/view");
  const { t: tGame } = useTranslation("game/vocabulary");
  const [period, setPeriodCookie] = usePeriod();
  const overall = period === Period.Overall;
  // Read off the painted document rather than the cookie, which answers with
  // the default on the render that builds the tree (`usePaintedRatingMetric`).
  const metric = usePaintedRatingMetric(initialMetric);
  const served = overall && metric === initialMetric;

  const { data, isLoading } = useSWR(
    served
      ? null
      : (["clans-top", region, period, metric, language, strict] as const),
    ([, r, p, m, lang, s]) =>
      unicum
        .region(r)
        .clans.top({
          metric: m,
          period: p,
          limit: LIMIT,
          ...(lang ? { lang } : { languages: "true" as const }),
          ...(s ? { strict: "true" as const } : {}),
        })
        .then((res) => res.results as unknown as TopClanByLanguageResult[]),
    { keepPreviousData: true },
  );
  const { data: periodStats } = useSWR(
    overall ? null : (["clans-languages", region, period] as const),
    ([, r, p]) =>
      unicum
        .region(r)
        .clans.languages(p)
        .then((res) => res.results as ClanLanguageCount[]),
    { keepPreviousData: true },
  );

  // The page's rows until the fetched ones land, faded while in flight: an
  // empty table under a filled heading reads as a failure. Once the reader is
  // back on the board the page was built with, its rows answer again: SWR's
  // `keepPreviousData` hands back the last fetched board when the key goes
  // null, which would leave the 30-day rows under the lifetime columns.
  const rows = served ? initial : (data ?? initial);
  const loading = !served && (isLoading || data === undefined);
  const stats = overall ? languageStats : (periodStats ?? languageStats);
  const filterCounts = language ? stats.find((s) => s.code === language) : null;

  // Reflect the window in the URL without a Next navigation, keeping the
  // lifetime URL clean and whatever else the query carries.
  function setPeriod(next: Period) {
    setPeriodCookie(next);
    const params = new URLSearchParams(window.location.search);
    if (next !== Period.Overall) params.set("period", next);
    else params.delete("period");
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`,
    );
  }

  // Adopt a `?period=` deep link once on mount: the page is static, so the
  // query is only readable here, and a shared link becomes the reader's saved
  // window, as on the player board.
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    const raw = new URLSearchParams(window.location.search).get("period");
    if (raw && isPeriod(raw)) setPeriodCookie(raw);
  }, [setPeriodCookie]);

  return (
    <>
      <PanelHeader className="flex flex-wrap items-center justify-between gap-3">
        <PanelTitle>
          <Interpolate
            template={t(title.key, {
              count: numberFormat(locale).format(rows.length),
              language: title.language ?? "",
              clans: title.people ?? "",
            })}
            values={{
              metric: (
                <RatingMetricInlineSelect className="-my-1 inline-flex! h-7! gap-1 px-1.5! py-0! align-middle text-xl! font-semibold [&_svg]:size-4" />
              ),
            }}
          />{" "}
          <PeriodInlineSelect
            period={period}
            periods={BOARD_PERIODS}
            label={(p) => tGame(`stronghold-periods.${p}`)}
            onChange={setPeriod}
          />
        </PanelTitle>
        <div className="flex flex-wrap items-center gap-2">
          <ClanLanguageSelect
            available={stats.map((s) => ({ code: s.code, clansCount: s.total }))}
            active={language}
            region={region}
            strict={strict}
          />
          {language && filterCounts && (
            <SegmentedControl
              active={strict ? "strict" : "any"}
              segments={[
                {
                  id: "any",
                  label: t("any-toggle"),
                  href: ROUTES.CLANS_BY_LANGUAGE(region, language),
                  count: filterCounts.total,
                },
                {
                  id: "strict",
                  label: t("strict-toggle"),
                  href: ROUTES.CLANS_BY_LANGUAGE(region, language, true),
                  count: filterCounts.strict,
                },
              ]}
            />
          )}
        </div>
      </PanelHeader>
      <PanelContent className={cn("p-0 transition-opacity", loading && "opacity-60")}>
        {/* No `omitBoard`: the crests a clan wears here are its stronghold
            placings, which this table is not one of. */}
        <TopClansBoard
          region={region}
          results={rows}
          metric={metric}
          recent={overall}
          period={overall ? "overall" : "30d"}
          language={language}
          strict={strict}
        />
      </PanelContent>
    </>
  );
}
