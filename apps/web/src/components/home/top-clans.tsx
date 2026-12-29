"use client";

import { useFormat } from "@/hooks/use-format";
import { GlossaryLabel } from "@/components/glossary/label";
import { Interpolate } from "@/components/interpolate";
import { ClanName } from "@/components/entity/clan-name";
import { clanIdentityFromRow } from "@/components/entity/clan-identity";
import { Period } from "@/hooks/use-period";
import { RankMedal } from "@/components/rank-medal";
import { RelativeTime } from "@/components/relative-time";
import { RATING_METRIC_LABEL, RatingMetric, ratingColorClass } from "@unicum.gg/shared";
import { RatingMetricInlineSelect } from "@/components/rating-metric-inline-select";
import { rankedByKey } from "@/components/home/ranked-by";
import PAGINATION from "@/constants/pagination";
import { usePaintedRatingMetric } from "@/hooks/use-rating-metric";
import { useTranslation } from "@/hooks/use-translation";
import useSWR from "swr";
import { unicum } from "@/services/sdk";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { styles } from "@/lib/styles";
import { cn } from "@/lib/utils";
import type { TopClanResult } from "@unicum.gg/core/wargaming/wot/clans/top";

import { Region, REGION_EMOJI, REGION_LABEL } from "@unicum.gg/wargaming";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

export type TopClansSlice = {
  /** The region these rows rank. The panel prints it in its own description, so
   * it travels with the rows rather than being read off the reader. */
  region: Region;
  results: TopClanResult[];
  computedAt: Date | null;
};

/**
 * The home page's clan board: nine rows of whichever clans lead the window.
 *
 * Metric-aware for the reason `TopPlayers` is, and measured the same way: the
 * home rendered one of these per metric with CSS showing one, which put two
 * thirds of the page's DOM in boards nobody can see.
 *
 * One region per page for the reason given there too, and it matters more here
 * than on the player board, because this panel prints the region in its own
 * description: the rows and that name come out of one object, so they cannot
 * disagree.
 */
export function TopClans({
  initial,
  initialMetric,
  period = Period.Overall,
}: {
  initial: TopClansSlice;
  /** The metric the page's rows rank by, which is the default one. */
  initialMetric: RatingMetric;
  period?: Period;
}) {
  const { t } = useTranslation("components/home/top-clans");
  const metric = usePaintedRatingMetric(initialMetric);
  const metricLabel = RATING_METRIC_LABEL[metric];

  const { data } = useSWR(
    metric === initialMetric
      ? null
      : (["home-top-clans", initial.region, metric, period] as const),
    ([, r, m, p]) =>
      unicum
        .region(r)
        .clans.top({ metric: m, period: p, limit: PAGINATION.SIZE.PREVIEW })
        .then((res) => ({
          region: r,
          results: res.results,
          computedAt: res.computed_at ? new Date(res.computed_at) : null,
        })),
    { keepPreviousData: true },
  );

  const { region, results, computedAt } = (data ?? initial) as TopClansSlice;

  return (
    <div className="flex h-full flex-col">
      <div className={cn("p-4", styles.mutedDescription)}>
        <Interpolate
          template={t(
            period === Period.Month
              ? `description.${rankedByKey("month", metric)}`
              : "description.overall",
          )}
          values={{
            region: `${REGION_EMOJI[region]} ${REGION_LABEL[region]}`,
            metric: <RatingMetricInlineSelect />,
          }}
        />
        {computedAt ? (
          <>
            {" "}
            <Interpolate
              template={t("updated")}
              values={{ when: <RelativeTime date={computedAt} /> }}
            />
          </>
        ) : null}
      </div>
      {results.length === 0 ? (
        <div className="mt-auto border-t border-fd-border p-6 text-center text-sm text-fd-muted-foreground">
          {t("empty")}
        </div>
      ) : (
        <div className="mt-auto">
          <Table className="mb-px! table-fixed [&_tr]:h-11">
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 whitespace-nowrap px-4! text-center!">
                  {t("rank")}
                </TableHead>
                <TableHead>{t("clan")}</TableHead>
                <TableHead className="w-28 truncate pr-4 text-right!">
                  {/* "Avg WN8" is WN8, averaged over the roster: a reader
                      hovering it wants the rating, not the arithmetic. */}
                  <GlossaryLabel label={metricLabel}>
                    {t("average", { metric: metricLabel })}
                  </GlossaryLabel>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.map((c, i) => (
                <ClanRow
                  key={c.clan_id}
                  clan={c}
                  rank={i + 1}
                  region={region}
                  metric={metric}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function ClanRow({
  clan,
  rank,
  region,
  metric,
}: {
  clan: TopClanResult;
  rank: number;
  region: Region;
  metric: RatingMetric;
}) {
  const { num } = useFormat();
  const colorClass = ratingColorClass(metric, clan.avg_wnx);
  return (
    <TableRow>
      <TableCell className="px-2! text-center font-mono tabular-nums text-muted-foreground">
        {rank === 1 || rank === 2 || rank === 3 ? (
          <RankMedal rank={rank} className="mx-auto" />
        ) : (
          rank
        )}
      </TableCell>
      <TableCell>
        <ClanName
          region={region}
          clan={clanIdentityFromRow(clan)}
          showEmblem
          showName
          size={14}
        />
      </TableCell>
      <TableCell
        className={cn(
          "pr-4 text-right font-semibold tabular-nums",
          colorClass,
        )}
      >
        {num(INT_FORMAT).format(clan.avg_wnx)}
      </TableCell>
    </TableRow>
  );
}
