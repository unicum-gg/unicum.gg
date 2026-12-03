import { numberFormat } from "@/lib/format";
import { GlossaryLabel } from "@/components/glossary/label";
import { ClanName } from "@/components/entity/clan-name";
import { clanIdentityFromRow } from "@/components/entity/clan-identity";
import { LanguageFlags } from "@/components/language-flags";
import { RankMedal } from "@/components/rank-medal";
import { RecentRatingCell, RecentRatingHead } from "@/components/players/list/recent-rating";
import { ClanBoard, RatingMetric, RATING_METRIC_LABEL, RATING_COLOR_CLASS, winrateColor, ratingColorClass, LanguageSource } from "@unicum.gg/shared";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { TopClanByLanguageResult } from "@/services/wargaming/wot/clans/top/by-language";
import type { Region } from "@unicum.gg/wargaming";
import { useTranslation } from "@/hooks/use-translation";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;
const PCT_FORMAT = {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
} as const;

export function TopClansList({
  region,
  results,
  metric,
  omitBoard,
  rankOffset = 0,
  recent = true,
  locale,
}: {
  region: Region;
  results: TopClanByLanguageResult[];
  metric: RatingMetric;
  /** Board this table is itself ranking, whose badge is dropped from the rows:
   * on the global WNX board, a "#1 WNX" crest beside row 1 only repeats the
   * rank column. The other boards' crests still show, and on a language board
   * nothing is dropped because being first in English is not being first
   * overall. */
  omitBoard?: ClanBoard;
  // Global rank of the first row (the page offset), so paginated pages keep the
  // true leaderboard rank instead of restarting at 1.
  rankOffset?: number;
  /** Print the 30-day figure beside the lifetime one. Off on the 30-day board,
   * whose ranking figure already is it. */
  recent?: boolean;
  locale: string;
}) {
  const { t } = useTranslation("components/clans/list/top-clans-list");
  const { t: tCol } = useTranslation("components/columns");
  if (results.length === 0) {
    return (
      <div className="px-4 py-12 text-center text-sm text-muted-foreground">
        {t("no-clans-match-this-filter")}</div>
    );
  }
  const colorFor = (v: number) => ratingColorClass(metric, v);
  return (
    <Table
      className={cn(
        // Consolidated layout overrides: same compact padding model as the
        // clan members table so /clans rows feel native to the rest of the
        // site rather than spaced out at a different rhythm.
        "my-0! table-fixed",
        "[&_td]:min-w-0 [&_td]:py-2!",
        "[&_tbody_td:first-child]:pl-4! [&_tbody_td:last-child]:pr-4!",
        "[&_thead_th:first-child]:pl-4! [&_thead_th:last-child]:pr-4!",
      )}
    >
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 text-center!">#</TableHead>
          <TableHead>{t("clan")}</TableHead>
          <TableHead className="w-24 text-center!">{tCol("members")}</TableHead>
          <TableHead className="hidden w-24 text-right! tabular-nums sm:table-cell">
            <GlossaryLabel>{t("wr")}</GlossaryLabel>
          </TableHead>
          {/* The 30-day column is hidden on a phone, so the rating is the
              last cell there and takes the row's edge padding itself. */}
          <TableHead className="w-24 text-right! max-sm:pr-4!">
            <GlossaryLabel label={RATING_METRIC_LABEL[metric]}>
              {RATING_METRIC_LABEL[metric]}
            </GlossaryLabel>
          </TableHead>
          {recent && (
            <RecentRatingHead metric={metric} className="hidden sm:table-cell" />
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {results.map((r, i) => {
          const rank = rankOffset + i + 1;
          return (
            <TableRow key={r.clan_id}>
              <TableCell className="text-center text-muted-foreground tabular-nums">
                {rank <= 3 ? (
                  <RankMedal rank={rank as 1 | 2 | 3} className="mx-auto" />
                ) : (
                  rank
                )}
              </TableCell>
              <TableCell>
                <ClanName
                  region={region}
                  clan={clanIdentityFromRow(r)}
                  showEmblem
                  showName
                  omitBoard={omitBoard}
                  size={14}
                  // The name shrinks rather than stretching, so the crests stay
                  // beside it instead of at the cell's far edge.
                  trailing={
                    r.languages.length > 0 ? (
                      <span className="ml-auto hidden h-4 shrink-0 sm:inline-flex">
                        <LanguageFlags
                          languages={r.languages}
                          source={LanguageSource.Declared}
                          size="s"
                          region={region}
                          link={false}
                        />
                      </span>
                    ) : null
                  }
                />
              </TableCell>
              <TableCell className="text-center text-muted-foreground tabular-nums">
                {numberFormat(locale, INT_FORMAT).format(r.members_count)}
              </TableCell>
              <TableCell
                className={cn(
                  "hidden text-right font-semibold tabular-nums sm:table-cell",
                  r.winrate != null && RATING_COLOR_CLASS[winrateColor(r.winrate)],
                )}
              >
                {r.winrate != null ? numberFormat(locale, PCT_FORMAT).format(r.winrate) : "—"}
              </TableCell>
              <TableCell
                className={cn(
                  "text-right font-semibold tabular-nums max-sm:pr-4!",
                  colorFor(r.avg_value),
                )}
              >
                {numberFormat(locale, INT_FORMAT).format(r.avg_value)}
              </TableCell>
              {recent && (
                <RecentRatingCell
                  metric={metric}
                  value={r.wnx_30d}
                  battles={r.battles_30d}
                  className="hidden sm:table-cell"
                />
              )}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
