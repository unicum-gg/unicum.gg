import type React from "react";
import { numberFormat } from "@/lib/format";
import { GlossaryLabel } from "@/components/glossary/label";
import { PlayerName } from "@/components/entity/player-name";
import { identityFromRow } from "@/components/entity/player-identity";
import { LanguageFlags } from "@/components/language-flags";
import { RankMedal } from "@/components/rank-medal";
import { RecentRatingCell, RecentRatingHead } from "@/components/players/list/recent-rating";
import { RATING_METRIC_LABEL, RatingMetric, RATING_COLOR_CLASS, winrateColor, ratingColorClass, LanguageSource } from "@unicum.gg/shared";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { OWN_ROW_CLASS } from "@/components/own-row/style";
import type { Region } from "@unicum.gg/wargaming";
import type { TopPlayerByLanguageResult } from "@/services/wargaming/wot/players/top/by-language";
import { useTranslation } from "@/hooks/use-translation";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;
const PCT_FORMAT = {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
} as const;

/**
 * The table's own layout, shared with the reader's floating row
 * (`MyPositionRow`), which is a second table and must line its columns up with
 * this one to read as one more row of it.
 */
export const TOP_PLAYERS_TABLE_CLASS = cn(
  // Same compact padding model as /clans so /players reads as a sibling page
  // rather than its own design.
  "my-0! table-fixed",
  "[&_td]:min-w-0 [&_td]:py-2!",
  "[&_tbody_td:first-child]:pl-4! [&_tbody_td:last-child]:pr-4!",
  "[&_thead_th:first-child]:pl-4! [&_thead_th:last-child]:pr-4!",
);

export function TopPlayersList({
  region,
  results,
  metric,
  rankOffset = 0,
  locale,
  recent = false,
  pending = false,
  highlight = null,
}: {
  region: Region;
  results: TopPlayerByLanguageResult[];
  metric: RatingMetric;
  // Global rank of the first row (the page offset), so paginated pages keep the
  // true leaderboard rank instead of restarting at 1.
  rankOffset?: number;
  locale: string;
  /**
   * Print the 30-day rating beside the lifetime one, as the clan members table
   * does. Only on a lifetime board: over a recent window the ranked figure is
   * already recent.
   */
  recent?: boolean;
  /**
   * The rows are a PAGE and the rest of the ranking is still on its way.
   *
   * It only decides whether the empty state may be SAID: "no player matches"
   * is a false answer while the board is still fetching the rows a filter
   * reaches, and a nickname ranked past the first page read as absent for as
   * long as that took.
   */
  pending?: boolean;
  /** The account to mark as the reader's own, when it is on this page. */
  highlight?: number | null;
}) {
  const { t } = useTranslation("components/players/list/view");
  const { t: tOwn } = useTranslation("components/players/list/top-players-list");
  if (results.length === 0 && !pending) {
    return (
      <div className="px-4 py-12 text-center text-sm text-muted-foreground">
        {tOwn("no-players-match-this-filter")}</div>
    );
  }
  return (
    <Table className={TOP_PLAYERS_TABLE_CLASS}>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 text-center!">#</TableHead>
          <TableHead>{t("columns.player")}</TableHead>
          <TableHead className="w-24 text-right! tabular-nums">
            <GlossaryLabel label={t("battles")}>{t("battles")}</GlossaryLabel>
          </TableHead>
          <TableHead className="hidden w-24 text-right! tabular-nums sm:table-cell">
            <GlossaryLabel>{tOwn("wr")}</GlossaryLabel>
          </TableHead>
          {/* The 30-day column is hidden on a phone, so the rating is the
              last cell there and takes the row's edge padding itself. */}
          <TableHead className={cn("w-24 text-right!", recent && "max-sm:pr-4!")}>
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
        {results.map((r, i) => (
          <TopPlayerRow
            key={r.account_id}
            region={region}
            row={r}
            rank={rankOffset + i + 1}
            metric={metric}
            locale={locale}
            recent={recent}
            highlight={r.account_id === highlight}
          />
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * One board row. Exported for the reader's floating row, which is this row
 * with their own figures, so the two cannot drift apart. `rankLabel` replaces
 * the printed rank (a deep place does not fit the column), and `nameTrailing`
 * replaces the language flags beside the name.
 */
export function TopPlayerRow({
  region,
  row: r,
  rank,
  metric,
  locale,
  recent,
  highlight = false,
  rankLabel,
  nameTrailing,
}: {
  region: Region;
  row: TopPlayerByLanguageResult;
  rank: number | null;
  metric: RatingMetric;
  locale: string;
  recent: boolean;
  highlight?: boolean;
  rankLabel?: React.ReactNode;
  nameTrailing?: React.ReactNode;
}) {
  return (
    <TableRow
      data-own={highlight || undefined}
      className={cn(highlight && OWN_ROW_CLASS)}
    >
      <TableCell
        className={cn(
          "text-center tabular-nums",
          highlight ? "font-semibold text-brand-strong" : "text-muted-foreground",
        )}
      >
        {rankLabel ??
          (rank != null && rank <= 3 ? (
            <RankMedal rank={rank as 1 | 2 | 3} className="mx-auto" />
          ) : (
            (rank ?? "—")
          ))}
      </TableCell>
      <TableCell>
        <PlayerName
          region={region}
          player={identityFromRow(r)}
          // The name shrinks rather than stretching, so the crests stay
          // beside it instead of being pushed to the cell's far edge.
          trailing={
            nameTrailing ??
            (r.languages.length > 0 ? (
              <span className="ml-auto hidden h-4 shrink-0 sm:inline-flex">
                <LanguageFlags
                  languages={r.languages}
                  source={LanguageSource.Inferred}
                  size="s"
                  region={region}
                  link={false}
                />
              </span>
            ) : null)
          }
        />
      </TableCell>
      <TableCell className="text-right text-muted-foreground tabular-nums">
        {numberFormat(locale, INT_FORMAT).format(r.battles)}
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
          "text-right font-semibold tabular-nums",
          recent && "max-sm:pr-4!",
          ratingColorClass(metric, r.wnx),
        )}
      >
        {numberFormat(locale, INT_FORMAT).format(r.wnx)}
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
}
