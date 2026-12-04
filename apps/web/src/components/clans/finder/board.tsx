"use client";

import { useCallback, useMemo } from "react";
import {
  LanguageSource,
  RATING_METRIC_LABEL,
  wnRatingMetric,
  type RatingMetric,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { FinderTable, type FinderClanRow } from "@/components/clans/finder/table";
import { PlayerName } from "@/components/entity/player-name";
import { FilterSubject } from "@/components/filter-subject";
import { LanguageFlags } from "@/components/language-flags";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import { RecruitmentOffer } from "@/components/recruitment/offer";
import { RecruitmentGap, RecruitmentPrompt } from "@/components/recruitment/prompt";
import { useRecruitmentRanking } from "@/components/recruitment/use-ranking";
import { TablePager, usePagination } from "@/components/table-pager";
import PAGINATION from "@/constants/pagination";
import ROUTES from "@/constants/routes";
import {
  type RangeColumn,
  useLeaderboardFilter,
} from "@/hooks/use-leaderboard-filter";
import { usePaintedRatingMetric } from "@/hooks/use-rating-metric";
import { useTranslation } from "@/hooks/use-translation";

export type { FinderClanRow };

type FinderPlayerRow = {
  nickname: string;
  battles: number | null;
  winrate: number | null;
  battles_30d: number | null;
  languages: string[];
} & Record<RatingMetric, number | null>;

/**
 * The clan finder's table.
 *
 * The page prerenders the general list (clans with room, by the median rating
 * of their active members, on the default metric). A signed-in reader gets the
 * same table ranked by fit for their own account; a signed-out one gets the
 * general list under the offer to sign in.
 */
export function ClanFinderBoard({
  region,
  initial,
  initialMetric,
  language,
}: {
  region: Region;
  initial: FinderClanRow[];
  initialMetric: RatingMetric;
  language: string | null;
}) {
  const { t } = useTranslation("components/clans/finder/board");
  const metric = usePaintedRatingMetric(initialMetric);
  const wnMetric = wnRatingMetric(metric);
  const ranking = useRecruitmentRanking<FinderClanRow, FinderPlayerRow>(
    "finder",
    region,
    metric,
    initialMetric,
    language,
  );
  const rows = useMemo(() => ranking.rows ?? initial, [ranking.rows, initial]);
  const subject = ranking.subject;
  const ranked = subject !== null;

  const searchFields = useCallback(
    (r: FinderClanRow) => [r.tag, r.name],
    [],
  );
  // English on purpose: a range column's label is the key its heading is read
  // under in `components/stat-labels`, which the filter bar translates.
  const rangeCols = useMemo<RangeColumn<FinderClanRow>[]>(
    () => [
      ...(ranked
        ? [{ key: "fit", label: "Fit", value: (r: FinderClanRow) => r.fit?.score ?? 0 }]
        : []),
      {
        // The 30-day rating follows the navbar's pick, as WNX for PR or WTR.
        key: "rating-30d",
        label: `${RATING_METRIC_LABEL[wnMetric]} (30d)`,
        value: (r) => r[`${wnMetric}_30d`] ?? 0,
      },
      { key: "active", label: "Active members (30d)", value: (r) => r.active_members },
      { key: "members", label: "Members", value: (r) => r.members_count },
      { key: "battles", label: "Battles (30d)", value: (r) => r.battles_30d ?? 0 },
      {
        key: "stronghold",
        label: "Stronghold battles (30d)",
        value: (r) => r.stronghold_battles_30d,
      },
    ],
    [ranked, wnMetric],
  );
  const { filtered, filters } = useLeaderboardFilter(rows, {
    searchFields,
    rangeCols,
    initialRangeCol: "active",
    syncUrl: true,
  });
  const { paged, pager } = usePagination(filtered, PAGINATION.SIZE.LEADERBOARD);
  const notice = ranking.gap && ranking.gap !== RecruitmentGap.SignedOut;

  return (
    <>
      {ranking.gap === RecruitmentGap.SignedOut && (
        <RecruitmentOffer side="finder" />
      )}
      {(notice || subject) && (
        <div className="border-b border-fd-border px-4 py-4">
          {notice && ranking.gap && (
            <RecruitmentPrompt
              gap={ranking.gap}
              side="finder"
              region={region}
              accountRegion={ranking.accountRegion}
            />
          )}
          {subject && (
            <p className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
              {t("ranked-for")}
              <PlayerName
                region={region}
                player={{ nickname: subject.nickname }}
                href={ROUTES.PLAYER(region, subject.nickname)}
              />
              {subject.languages.length > 0 && (
                <span className="inline-flex h-4">
                  <LanguageFlags
                    languages={subject.languages}
                    source={LanguageSource.Inferred}
                    size="s"
                    region={region}
                    link={false}
                  />
                </span>
              )}
            </p>
          )}
        </div>
      )}
      <div className="border-b border-fd-border px-4 py-2.5">
        <LeaderboardFilterBar filters={filters} searchNoun={FilterSubject.Clans} />
      </div>
      {filtered.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-muted-foreground">
          {t("empty")}
        </div>
      ) : (
        <FinderTable
          region={region}
          rows={paged}
          ranked={ranked}
          firstRank={pager.firstShown}
          loading={ranking.loading}
          reader={subject}
        />
      )}
      {pager.total > 0 && <TablePager pager={pager} />}
    </>
  );
}
