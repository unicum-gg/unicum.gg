"use client";

import { useOwnRowInView } from "@/components/own-row/in-view";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelTitle,
} from "@/components/panel";
import {
  useManeuversEdition,
} from "@/components/maneuvers/edition-context";
import { maneuversEditionName } from "@/components/maneuvers/edition-name";
import { ManeuversEditionSelect } from "@/components/maneuvers/edition-select";
import { ManeuversFilterBar } from "@/components/maneuvers/filter-bar";
import { useManeuversRows } from "@/components/maneuvers/use-board-rows";
import { TablePager } from "@/components/table-pager";
import { Table, TableBody } from "@/components/ui/table";
import {
  MANEUVERS_CLANS_TABLE_CLASS,
  ManeuversClanRow,
  ManeuversClansHead,
} from "@/components/clans/list/maneuvers/row";
import {
  ManeuversClanOwnRow,
  useManeuversClanPosition,
} from "@/components/clans/list/maneuvers/own-row";
import { jumpToOwnRow } from "@/components/own-row/jump";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { FilterSubject } from "@/components/filter-subject";
import { ManeuversBoardKind } from "@unicum.gg/shared";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

/**
 * The clan half of a Maneuvers edition, in the site's own board chrome: a
 * bordered `Panel` and the ranked table with medals, emblems, coloured tags
 * and the clans' placing crests, plus what each moved over the last day.
 */
export function ManeuversClansBoard() {
  const { t } = useTranslation("components/clans/list/maneuvers/view");
  const { date, num } = useFormat();
  const { t: tEdition } = useTranslation("components/maneuvers/edition-name");
  const { region, board, requested } = useManeuversEdition();
  const { edition } = board;
  const rows = useManeuversRows(ManeuversBoardKind.Clans);
  const clans = rows.data.clans;
  const { loading, pager, sort, toggle } = rows;
  // Absent rather than a column of dashes until the captures reach back a day.
  const measured = clans.some((r) => r.gain24h != null);
  const ranked = board.standing?.clanCount ?? 0;

  const cutoff = edition?.clanGoldPositions ?? null;
  // The reader's clan in the edition on screen, at the edition's own place;
  // the whole board pages server-side, so a held place always names a page.
  const position = useManeuversClanPosition(region, edition?.eventName ?? null);
  const own = position?.clan?.clanId ?? null;
  const onPage = own != null && clans.some((r) => r.clanId === own);
  // Shown until the reader's row is on screen, not merely on the page: a row
  // further down the page is still one the reader cannot see.
  const ownInView = useOwnRowInView(onPage, clans[0]?.clanId ?? 0);
  const ownRank = position?.rank ?? null;
  const jump =
    ownRank != null && ownRank <= ranked
      ? () => jumpToOwnRow(() => rows.showPlace(ownRank))
      : undefined;

  return (
    <Panel>
      <PanelHeader className="flex flex-wrap items-center justify-between gap-3">
        <PanelTitle>{t("board", { count: num(INT_FORMAT).format(ranked) })}</PanelTitle>
        <ManeuversEditionSelect />
      </PanelHeader>
      <PanelContent className="p-0">
        {/* The filter row under the header, as on the Onslaught board: the
            header holds what picks the edition, this row what narrows it. */}
        {edition && ranked > 0 ? (
          <ManeuversFilterBar
            rows={rows}
            subject={FilterSubject.Clans}
            ranked={ranked}
            measured={measured}
          />
        ) : null}
        <div className={cn(loading && "opacity-60")}>
        {/* An edition we hold nothing for: nothing ever recorded on this
            server, or a past one nobody captured while it ran (the source
            keeps no history). Said plainly rather than drawn as an empty
            board, which reads as one everybody lost. */}
        {!edition ? (
          <div className="min-h-32 px-4 py-12 text-center text-sm text-muted-foreground">
            {loading
              ? null
              : requested
                ? t("not-recorded", {
                    edition: maneuversEditionName(requested, tEdition),
                  })
                : t("no-edition")}
          </div>
        ) : (
          <>
            {clans.length === 0 && rows.filtering ? (
              <div className="text-muted-foreground px-4 py-12 text-center text-sm">
                {t("no-match")}
              </div>
            ) : clans.length === 0 ? (
              <div className="text-muted-foreground px-4 py-12 text-center text-sm">
                {edition.startDate
                  ? t("not-started", { date: date("d MMMM yyyy").format(edition.startDate) })
                  : t("not-started-undated")}
              </div>
            ) : (
              <>
                <Table className={MANEUVERS_CLANS_TABLE_CLASS}>
                  <ManeuversClansHead measured={measured} sort={sort} toggle={toggle} />
                  <TableBody>
                    {clans.map((row) => (
                      <ManeuversClanRow
                        key={row.clanId}
                        region={region}
                        row={row}
                        cutoffPlace={cutoff}
                        ranked={ranked}
                        measured={measured}
                        highlight={row.clanId === own}
                      />
                    ))}
                  </TableBody>
                </Table>
                {position && !ownInView && (
                  <ManeuversClanOwnRow
                    region={region}
                    position={position}
                    cutoffPlace={cutoff}
                    measured={measured}
                    sort={sort}
                    toggle={toggle}
                    onJump={jump}
                  />
                )}
                {pager.total > 0 && <TablePager pager={pager} />}
              </>
            )}
          </>
        )}
        </div>
      </PanelContent>
    </Panel>
  );
}
