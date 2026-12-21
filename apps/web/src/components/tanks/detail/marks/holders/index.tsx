"use client";

import { useCallback, useMemo } from "react";
import { WN_RATING_METRICS } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import type { TankMarkHolder } from "@/app/api/[region]/tanks/[slug]/mark-holders/schema.api";
import { PuzzlePieceIcon } from "@phosphor-icons/react/dist/ssr";
import { FilterSubject } from "@/components/filter-subject";
import { useOwnRowInView } from "@/components/own-row/in-view";
import { goToBoardPage, jumpToOwnRow } from "@/components/own-row/jump";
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
import { TablePager, usePagination } from "@/components/table-pager";
import {
  MarkHoldersOwnRow,
  useTankMarkPosition,
} from "@/components/tanks/detail/marks/holders/own-row";
import {
  combined,
  MARK_HOLDERS_TABLE_CLASS,
  MarkHolderRow,
  MarkHoldersHead,
} from "@/components/tanks/detail/marks/holders/row";
import { Table, TableBody } from "@/components/ui/table";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import {
  type RangeColumn,
  useLeaderboardFilter,
} from "@/hooks/use-leaderboard-filter";
import { useTranslation } from "@/hooks/use-translation";

const INT = { maximumFractionDigits: 0 } as const;
const PAGE_SIZE = 25;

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
  /** Every three-mark holder we know of; the table holds the fastest. */
  threeMarkHolders: number;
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

  // The reader's own row, in the list and floating under it.
  const position = useTankMarkPosition(region, slug);
  const own = position?.holder?.account_id ?? null;
  const onPage = own != null && paged.some((h) => h.account_id === own);
  // Shown until the reader's row is on screen, not merely on the page.
  const ownInView = useOwnRowInView(onPage, pager.firstShown);
  const ownRank = position?.listed ? position.rank : null;
  const onJump = useCallback(() => {
    if (ownRank == null) return;
    // The place is in the whole list, so the filters that may hide it go.
    jumpToOwnRow(() => goToBoardPage(pager, ownRank), filters.clear);
  }, [ownRank, pager, filters.clear]);

  if (holders.length === 0) return null;

  // A column only the mod fills is drawn only when somebody on this vehicle
  // runs it, rather than as a column of dashes on nearly every vehicle.
  const hasProgress = rows.some((h) => h.mark_percent != null);
  // Same for a rating: a vehicle with no expected values for one has no figure
  // to paint, and a column of blanks reads as data we lost.
  const ratings = WN_RATING_METRICS.filter((m) =>
    rows.some((h) => h[m] != null),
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
            {t(
              shown === 0
                ? "summary-none"
                : shown < rows.length
                  ? "summary-all"
                  : "summary-fastest",
              {
                shown: num(INT).format(shown),
                total: num(INT).format(Math.max(threeMarkHolders, shown)),
              },
            )}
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
                href={ROUTES.MODS}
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
            <Table className={MARK_HOLDERS_TABLE_CLASS}>
              <MarkHoldersHead hasProgress={hasProgress} ratings={ratings} />
              <TableBody>
                {paged.map((h) => (
                  <MarkHolderRow
                    key={h.account_id}
                    holder={h}
                    region={region}
                    slug={slug}
                    hasProgress={hasProgress}
                    ratings={ratings}
                    highlight={h.account_id === own}
                  />
                ))}
              </TableBody>
            </Table>
          )}
          {pager.total > PAGE_SIZE ? <TablePager pager={pager} /> : null}
          {position && !ownInView && (
            <MarkHoldersOwnRow
              region={region}
              slug={slug}
              tankName={tankName}
              hasProgress={hasProgress}
              ratings={ratings}
              position={position}
              onJump={onJump}
            />
          )}
        </PanelContent>
      </Panel>
    </>
  );
}
