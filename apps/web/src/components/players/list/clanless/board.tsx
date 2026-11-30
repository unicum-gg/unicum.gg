"use client";

import { useCallback, useMemo, useState } from "react";
import type { RatingMetric } from "@unicum.gg/shared";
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
  const ranking = useRecruitmentRanking<ClanlessRow, ClanlessClanRow>(
    "clanless",
    region,
    metric,
    initialMetric,
    language,
  );
  const rows = useMemo(() => ranking.rows ?? initial, [ranking.rows, initial]);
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
      { key: "battles-30d", label: "Battles (30d)", value: (r) => r.battles_30d },
      { key: "clan-battles", label: "Clan battles", value: clanBattles },
      {
        key: "days-without-clan",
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
    [ranked, now],
  );
  const { filtered, filters } = useLeaderboardFilter(rows, {
    searchFields,
    rangeCols,
    initialRangeCol: "battles-30d",
    syncUrl: true,
  });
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
          {t("empty")}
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
