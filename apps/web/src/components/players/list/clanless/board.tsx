"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  RATING_METRIC_LABEL,
  wnRatingMetric,
  type DaysWithoutClan,
  type RatingMetric,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { ClanName } from "@/components/entity/clan-name";
import { FilterSubject } from "@/components/filter-subject";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import {
  ClanlessTable,
  clanBattles,
  type ClanlessRow,
} from "@/components/players/list/clanless/table";
import { RecruitmentOffer } from "@/components/recruitment/offer";
import { RecruitmentGap, RecruitmentPrompt } from "@/components/recruitment/prompt";
import { useRecruitmentRanking } from "@/components/recruitment/use-ranking";
import { TablePager, usePagination } from "@/components/table-pager";
import PAGINATION from "@/constants/pagination";
import { useFormat } from "@/hooks/use-format";
import {
  type RangeColumn,
  useLeaderboardFilter,
} from "@/hooks/use-leaderboard-filter";
import { usePaintedRatingMetric } from "@/hooks/use-rating-metric";
import { useTranslation } from "@/hooks/use-translation";

export type { ClanlessRow };

const INT = { maximumFractionDigits: 0 } as const;

/** The range column the server bounds rather than the loaded rows. */
const DAYS_WITHOUT_CLAN = "days-without-clan";

const NO_BOUNDS: DaysWithoutClan = { min: null, max: null };

/** One typed bound as whole days, or null when empty or not a day count. */
function dayBound(raw: string): number | null {
  const n = Number(raw);
  return raw !== "" && Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

type ClanlessClanRow = {
  tag: string;
  name: string;
  color: string;
  emblem: string | null;
  active_members: number;
};

/**
 * The clanless board's table.
 *
 * Same split as the clan finder: the page prerenders the general list (active
 * clanless players by rating), a signed-in member of a clan gets the same table
 * ranked by how well each player fits their clan's active members, and a
 * signed-out reader gets the general list under the offer to sign in.
 */
export function ClanlessBoard({
  region,
  initial,
  initialMetric,
  language,
}: {
  region: Region;
  initial: ClanlessRow[];
  initialMetric: RatingMetric;
  language: string | null;
}) {
  const { num } = useFormat();
  const { t } = useTranslation("components/players/list/clanless/board");
  const metric = usePaintedRatingMetric(initialMetric);
  const wnMetric = wnRatingMetric(metric);
  // The range filter's "days without a clan" bounds, sent to the server once
  // typing settles: over the loaded rows alone, which are the best by rating,
  // it would find a handful of the players it asks for. Held here because the
  // filter is declared after the ranking it feeds.
  const [days, setDays] = useState<DaysWithoutClan>(NO_BOUNDS);
  const ranking = useRecruitmentRanking<ClanlessRow, ClanlessClanRow>(
    "clanless",
    region,
    metric,
    initialMetric,
    language,
    days,
  );
  const bounded = days.min !== null || days.max !== null;
  // The prerendered rows are the unbounded list: while bounds are asked for
  // and their rows are on their way, show none rather than the wrong ones.
  const rows = useMemo(
    () => ranking.rows ?? (bounded ? [] : initial),
    [ranking.rows, initial, bounded],
  );
  const subject = ranking.subject;
  const ranked = subject !== null;

  // Read once per mount: the day count only needs to be right to the day.
  const [now] = useState(() => Date.now());
  const searchFields = useCallback(
    (r: ClanlessRow) => [r.nickname, r.last_clan_tag],
    [],
  );
  // English on purpose: a range column's label is the key its heading is read
  // under in `components/stat-labels`, which the filter bar translates.
  const rangeCols = useMemo<RangeColumn<ClanlessRow>[]>(
    () => [
      ...(ranked
        ? [{ key: "fit", label: "Fit", value: (r: ClanlessRow) => r.fit?.score ?? 0 }]
        : []),
      {
        // The 30-day rating follows the navbar's pick, as WNX for PR or WTR.
        key: "rating-30d",
        label: `${RATING_METRIC_LABEL[wnMetric]} (30d)`,
        value: (r) => r[`${wnMetric}_30d`] ?? 0,
      },
      { key: "battles-30d", label: "Battles (30d)", value: (r) => r.battles_30d },
      { key: "clan-battles", label: "Clan battles", value: clanBattles },
      {
        key: DAYS_WITHOUT_CLAN,
        label: "Days without a clan",
        // A player never in a clan has been without one for their whole
        // account, which sorts them past everybody who ever left one.
        value: (r) =>
          r.last_clan_left_at
            ? Math.floor((now - Date.parse(r.last_clan_left_at)) / 86_400_000)
            : Number.MAX_SAFE_INTEGER,
      },
      { key: "battles", label: "Battles", value: (r) => r.battles },
    ],
    [ranked, now, wnMetric],
  );
  const { filtered, filters } = useLeaderboardFilter(rows, {
    searchFields,
    rangeCols,
    initialRangeCol: "battles-30d",
    syncUrl: true,
    total: bounded ? (ranking.total ?? undefined) : undefined,
  });
  const onDays = filters.rangeCol === DAYS_WITHOUT_CLAN;
  const min = dayBound(onDays ? filters.minVal.trim() : "");
  const max = dayBound(onDays ? filters.maxVal.trim() : "");
  // Once typing settles, so a bound is one request rather than one a keystroke.
  useEffect(() => {
    const id = setTimeout(
      () => setDays((prev) => (prev.min === min && prev.max === max ? prev : { min, max })),
      400,
    );
    return () => clearTimeout(id);
  }, [min, max]);
  const { paged, pager } = usePagination(filtered, PAGINATION.SIZE.LEADERBOARD);
  const notice = ranking.gap && ranking.gap !== RecruitmentGap.SignedOut;

  return (
    <>
      {ranking.gap === RecruitmentGap.SignedOut && (
        <RecruitmentOffer side="clanless" />
      )}
      {(notice || subject) && (
        <div className="border-b border-fd-border px-4 py-4">
          {notice && ranking.gap && (
            <RecruitmentPrompt
              gap={ranking.gap}
              side="clanless"
              region={region}
              accountRegion={ranking.accountRegion}
            />
          )}
          {subject && (
            <p className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
              {t("ranked-for")}
              <ClanName
                region={region}
                clan={{
                  tag: subject.tag,
                  color: subject.color,
                  name: subject.name,
                  emblem: subject.emblem,
                }}
                showEmblem
                size={14}
              />
              <span>
                {t("active-members", {
                  count: num(INT).format(subject.active_members),
                })}
              </span>
            </p>
          )}
        </div>
      )}
      <div className="border-b border-fd-border px-4 py-2.5">
        <LeaderboardFilterBar filters={filters} searchNoun={FilterSubject.Players} />
      </div>
      {filtered.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-muted-foreground">
          {ranking.loading ? t("loading") : t("empty")}
        </div>
      ) : (
        <ClanlessTable
          region={region}
          rows={paged}
          ranked={ranked}
          firstRank={pager.firstShown}
          loading={ranking.loading}
        />
      )}
      {pager.total > 0 && <TablePager pager={pager} />}
    </>
  );
}
