"use client";

import { useMemo } from "react";
import {
  RATING_COLOR_CLASS,
  RATING_METRIC_LABEL,
  RatingMetric,
  WN_RATING_METRICS,
  type WnRatingMetric,
  winrateColor,
  wn7Color,
  wn8Color,
  wnxColor,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import type { TankMarkHolder } from "@/app/api/[region]/tanks/[slug]/mark-holders/schema.api";
import { PuzzlePieceIcon } from "@phosphor-icons/react/dist/ssr";
import { PlayerName } from "@/components/entity/player-name";
import { identityFromRow } from "@/components/entity/player-identity";
import { FilterSubject } from "@/components/filter-subject";
import { GlossaryLabel } from "@/components/glossary/label";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelSeparator,
  PanelTitle,
} from "@/components/panel";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import { CtaCard } from "@/components/cta-card";
import Link from "@/components/link";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import { RankMedal } from "@/components/rank-medal";
import { TablePager, usePagination } from "@/components/table-pager";
import { MOE_COLORS, MoEIcon } from "@/components/tanks/moe-icon";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import {
  type RangeColumn,
  useLeaderboardFilter,
} from "@/hooks/use-leaderboard-filter";
import { useTranslation } from "@/hooks/use-translation";
import { styles } from "@/lib/styles";
import { cn } from "@/lib/utils";

const INT = { maximumFractionDigits: 0 } as const;
const PCT = { minimumFractionDigits: 1, maximumFractionDigits: 1 } as const;
const PROGRESS = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
} as const;
const PAGE_SIZE = 25;

/** Each WN rating's 30-day account figure on a holder row. */
const RECENT = {
  [RatingMetric.Wn7]: "wn7_30d",
  [RatingMetric.Wn8]: "wn8_30d",
  [RatingMetric.Wnx]: "wnx_30d",
} as const satisfies Record<WnRatingMetric, keyof TankMarkHolder>;

const RATING_COLOR: Record<WnRatingMetric, (value: number) => string> = {
  [RatingMetric.Wn7]: (value) => RATING_COLOR_CLASS[wn7Color(value)],
  [RatingMetric.Wn8]: (value) => RATING_COLOR_CLASS[wn8Color(value)],
  [RatingMetric.Wnx]: (value) => RATING_COLOR_CLASS[wnxColor(value)],
};

/** The glossary entry the Combined heading opens, by its English anchor: the
 * anchors match on the label the glossary was written against, whatever the
 * reader's language. */
const COMBINED_ANCHOR = "Combined damage";

const combined = (h: TankMarkHolder) => h.avg_damage + h.avg_assist;

// Module scope, so the filter hook sees one reference for the page's life.
const searchHolder = (h: TankMarkHolder) => [h.nickname, h.clan_tag];

/**
 * Who holds Marks of Excellence on this vehicle: one ranking, the three-mark
 * holders first and the lower levels only where there are not enough of them
 * to fill it (see `*_top_marks_by_tank`).
 *
 * Drawn as the Performances tab's top players board (the medal, the name with
 * its clan and crests, the muted record, the painted rating on the metric
 * picked in the navbar), ranked on how few battles the mark took, since doing
 * it fast is the feat, ties broken on combined damage per battle. Each row
 * wears its level, since the bottom of a short list is a lower one.
 *
 * The three-mark holders running the mod lead the list by their exact
 * percentage (ordered by the endpoint), which is both the one figure only
 * the mod can prove and the reason to install it.
 */
export function TankMarkHolders({
  region,
  slug,
  tankName,
  holders,
  threeMarkHolders,
}: {
  region: Region;
  /** A name leads to that player's page on this vehicle. */
  slug: string;
  tankName: string;
  holders: TankMarkHolder[];
  /** Every three-mark holder the nightly pass found, the count the
   * thresholds above print; the table holds the fastest of them. */
  threeMarkHolders: number | null;
}) {
  const { t } = useTranslation("components/tanks/detail/marks/holders/index");
  const { num } = useFormat();

  const rows = holders;

  const rangeCols = useMemo<RangeColumn<TankMarkHolder>[]>(
    () => [
      { key: "marked", label: t("marked"), value: (h) => h.marked_by },
      { key: "combined", label: t("combined"), value: combined },
      { key: "damage", label: t("damage"), value: (h) => h.avg_damage },
      { key: "battles", label: t("battles"), value: (h) => h.battles },
      { key: "winrate", label: t("wr"), value: (h) => h.winrate },
    ],
    [t],
  );
  const { filtered, filters } = useLeaderboardFilter(rows, {
    searchFields: searchHolder,
    rangeCols,
    initialRangeCol: "marked",
    syncUrl: true,
    paramPrefix: "holders-",
  });
  const { paged, pager } = usePagination(filtered, PAGE_SIZE, {
    param: "holders",
  });

  if (holders.length === 0) return null;

  // A column only the mod fills is drawn only when somebody on this vehicle
  // runs it, rather than as a column of dashes on nearly every vehicle.
  const hasProgress = rows.some((h) => h.mark_percent != null);
  // Same for a rating: a vehicle with no expected values for one has no figure
  // to paint, and a column of blanks reads as data we lost.
  const ratings = WN_RATING_METRICS.filter((m) =>
    rows.some((h) => h[m] != null),
  );
  // The account's last 30 days beside the career on this vehicle, which is
  // what a recruiter reads a mark list for: is this player still that good.
  const recent = WN_RATING_METRICS.filter((m) =>
    rows.some((h) => h[RECENT[m]] != null),
  );

  const shown = rows.filter((h) => h.marks === 3).length;

  return (
    <>
      <PanelSeparator />
      <Panel>
        <PanelHeader>
          <PanelTitle>{t("title", { tank: tankName })}</PanelTitle>
        </PanelHeader>
        <PanelContent className="p-0">
          <p className="px-4 py-3 text-sm text-fd-muted-foreground">
            {t("intro", { tank: tankName })}{" "}
            {/* Never fewer than the table shows: the count is the night's, a
                holder read since then can already be listed. */}
            {threeMarkHolders != null
              ? t(
                  shown === 0
                    ? "summary-none"
                    : shown < rows.length
                      ? "summary-all"
                      : "summary-fastest",
                  {
                    shown: num(INT).format(shown),
                    total: num(INT).format(Math.max(threeMarkHolders, shown)),
                  },
                )
              : null}
          </p>
          {/* The offer the ordering makes: every three-mark holder running
              the mod leads this list, so it sits right above them, telling the
              reader how to join them. Above rather than under the table, where
              the vehicle page's own Discord card already closes the tab. */}
          <div className="border-t border-fd-border p-4">
            <CtaCard
              heading={t("mod-heading", { tank: tankName })}
              description={t("mod-blurb", { name: APP.NAME })}
            >
              <Link
                href={ROUTES.MOD}
                className={buttonVariants({ variant: "primary" })}
              >
                <PuzzlePieceIcon weight="fill" className="mr-2 size-4" />
                {t("mod-cta")}
              </Link>
            </CtaCard>
          </div>
          <div className="border-y border-fd-border px-4 py-2.5">
            <LeaderboardFilterBar
              filters={filters}
              searchNoun={FilterSubject.Players}
            />
          </div>
          {filtered.length === 0 ? (
            <div className="px-4 py-12 text-center text-sm text-muted-foreground">
              {t("no-match")}
            </div>
          ) : (
            <Table className="mb-px! [&_tr]:h-11">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 whitespace-nowrap px-4! text-center!">
                    #
                  </TableHead>
                  <TableHead>{t("player")}</TableHead>
                  <TableHead className="w-16 text-center!">
                    {t("marks-col")}
                  </TableHead>
                  {hasProgress ? (
                    <TableHead className="w-24 text-right!">
                      <GlossaryLabel tip={t("progress-tip")}>
                        {t("progress")}
                      </GlossaryLabel>
                    </TableHead>
                  ) : null}
                  <TableHead className="w-28 text-right!">
                    <GlossaryLabel tip={t("marked-tip")}>
                      {t("marked")}
                    </GlossaryLabel>
                  </TableHead>
                  <TableHead
                    className={cn(styles.hiddenColumn, "w-20 text-right!")}
                  >
                    <GlossaryLabel>{t("battles")}</GlossaryLabel>
                  </TableHead>
                  <TableHead className="hidden w-24 text-right! md:table-cell">
                    <GlossaryLabel>{t("damage")}</GlossaryLabel>
                  </TableHead>
                  <TableHead className="hidden w-24 text-right! lg:table-cell">
                    <GlossaryLabel>{t("assist")}</GlossaryLabel>
                  </TableHead>
                  <TableHead className="w-28 text-right!">
                    <GlossaryLabel label={COMBINED_ANCHOR}>
                      {t("combined")}
                    </GlossaryLabel>
                  </TableHead>
                  <TableHead className="hidden w-20 text-right! md:table-cell">
                    <GlossaryLabel>{t("wr")}</GlossaryLabel>
                  </TableHead>
                  {ratings.map((m) => (
                    <TableHead
                      key={m}
                      data-rating-wn-col={m}
                      className="hidden w-20 pr-4 text-right! sm:table-cell"
                    >
                      <GlossaryLabel label={RATING_METRIC_LABEL[m]}>
                        {RATING_METRIC_LABEL[m]}
                      </GlossaryLabel>
                    </TableHead>
                  ))}
                  {recent.map((m) => (
                    <TableHead
                      key={`${m}-30d`}
                      data-rating-wn-col={`${m}-30d`}
                      className="hidden w-24 pr-4 text-right! sm:table-cell"
                    >
                      <GlossaryLabel
                        tip={t("recent-tip", {
                          metric: RATING_METRIC_LABEL[m],
                        })}
                      >
                        {t("recent", { metric: RATING_METRIC_LABEL[m] })}
                      </GlossaryLabel>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.map((h) => (
                  <TableRow key={h.account_id}>
                    <TableCell className="px-2! text-center font-mono tabular-nums text-muted-foreground">
                      {h.rank === 1 || h.rank === 2 || h.rank === 3 ? (
                        <RankMedal rank={h.rank} className="mx-auto" />
                      ) : (
                        h.rank
                      )}
                    </TableCell>
                    <TableCell className="min-w-0">
                      {/* To this player's page ON THIS VEHICLE, as the
                          loadouts board does: the reader is on the vehicle. */}
                      <PlayerName
                        region={region}
                        player={identityFromRow(h)}
                        href={ROUTES.PLAYER_TANK(region, h.nickname, slug)}
                      />
                    </TableCell>
                    <TableCell
                      className="text-center"
                      title={t("marks", { count: h.marks })}
                    >
                      <span className="inline-flex justify-center">
                        <MoEIcon
                          bars={h.marks as 1 | 2 | 3}
                          color={MOE_COLORS[h.marks as 1 | 2 | 3]}
                        />
                      </span>
                    </TableCell>
                    {hasProgress ? (
                      <TableCell className="text-right tabular-nums">
                        {/* The mod's own figure, and the reason this row may
                            lead: the pill says where it comes from and how to
                            get one. */}
                        {h.mark_percent != null ? (
                          <Link
                            href={ROUTES.MOD}
                            title={t("mod-pill")}
                            className="inline-flex items-center gap-1.5 font-semibold hover:underline"
                          >
                            <PuzzlePieceIcon
                              weight="fill"
                              className="size-3.5 text-primary"
                            />
                            {num(PROGRESS).format(h.mark_percent)}%
                          </Link>
                        ) : null}
                      </TableCell>
                    ) : null}
                    <TableCell
                      className="text-right font-semibold tabular-nums"
                      title={
                        h.mark_observed
                          ? undefined
                          : t("marked-unobserved", { battles: h.marked_by })
                      }
                    >
                      {/* Already there when we first saw the vehicle: the
                          figure is when we started looking, said as a bound. */}
                      {h.mark_observed
                        ? num(INT).format(h.marked_by)
                        : `≤ ${num(INT).format(h.marked_by)}`}
                    </TableCell>
                    <TableCell
                      className={cn(
                        styles.hiddenColumn,
                        "text-right tabular-nums text-muted-foreground",
                      )}
                    >
                      {num(INT).format(h.battles)}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums text-muted-foreground md:table-cell">
                      {num(INT).format(h.avg_damage)}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums text-muted-foreground lg:table-cell">
                      {num(INT).format(h.avg_assist)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {num(INT).format(combined(h))}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "hidden text-right tabular-nums md:table-cell",
                        RATING_COLOR_CLASS[winrateColor(h.winrate / 100)],
                      )}
                    >
                      {num(PCT).format(h.winrate)}%
                    </TableCell>
                    {ratings.map((m) => {
                      const value = h[m];
                      return (
                        <TableCell
                          key={m}
                          data-rating-wn-col={m}
                          className={cn(
                            "hidden pr-4 text-right font-semibold tabular-nums sm:table-cell",
                            value != null && RATING_COLOR[m](value),
                          )}
                        >
                          {value != null ? num(INT).format(value) : null}
                        </TableCell>
                      );
                    })}
                    {recent.map((m) => {
                      const value = h[RECENT[m]];
                      return (
                        <TableCell
                          key={`${m}-30d`}
                          data-rating-wn-col={`${m}-30d`}
                          className={cn(
                            "hidden pr-4 text-right font-semibold tabular-nums sm:table-cell",
                            value != null && RATING_COLOR[m](value),
                          )}
                        >
                          {value != null ? num(INT).format(value) : null}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {pager.total > PAGE_SIZE ? <TablePager pager={pager} /> : null}
        </PanelContent>
      </Panel>
    </>
  );
}
