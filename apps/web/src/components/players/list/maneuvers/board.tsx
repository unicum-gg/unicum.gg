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
  MANEUVERS_PLAYERS_TABLE_CLASS,
  ManeuversPlayerRow,
  ManeuversPlayersHead,
} from "@/components/players/list/maneuvers/row";
import { jumpToOwnRow } from "@/components/own-row/jump";
import {
  ManeuversOwnRow,
  useManeuversPosition,
} from "@/components/players/list/maneuvers/own-row";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { FilterSubject } from "@/components/filter-subject";
import { ManeuversBoardKind } from "@unicum.gg/shared";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

/**
 * The player half of a Maneuvers edition, in the site's own board chrome: a
 * bordered `Panel` and the ranked table with medals, coloured clan tags and
 * the players' crests, plus what each moved over the last day.
 *
 * Client, like every other board: the table paginates in the browser and the
 * figures read through `useFormat`, so the numbers wear the reader's locale.
 */
export function ManeuversPlayersBoard() {
  const { t } = useTranslation("components/players/list/maneuvers/view");
  const { date, num } = useFormat();
  const { t: tEdition } = useTranslation("components/maneuvers/edition-name");
  const { region, board, requested } = useManeuversEdition();
  const { edition } = board;
  const rows = useManeuversRows(ManeuversBoardKind.Players);
  const players = rows.data.players;
  const { loading, pager, sort, toggle } = rows;
  // Absent rather than a column of dashes until the captures reach back a day.
  const measured = players.some((r) => r.gain24h != null);
  const ranked = board.standing?.playerCount ?? 0;

  const cutoff = edition?.tankRewardPositions ?? null;
  // The reader's own place in the edition on screen, the edition's own.
  const position = useManeuversPosition(region, edition?.eventName ?? null);
  const own = position?.player?.accountId ?? null;
  const onPage = own != null && players.some((r) => r.accountId === own);
  // Shown until the reader's row is on screen, not merely on the page: a row
  // further down the page is still one the reader cannot see.
  const ownInView = useOwnRowInView(onPage, players[0]?.accountId ?? 0);
  // The whole board pages server-side, so a held place always names a page
  // once it is back in its own order with nothing narrowing it.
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
            subject={FilterSubject.Players}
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
            {players.length === 0 && rows.filtering ? (
              <div className="text-muted-foreground px-4 py-12 text-center text-sm">
                {t("no-match")}
              </div>
            ) : players.length === 0 ? (
              <div className="text-muted-foreground px-4 py-12 text-center text-sm">
                {edition.startDate
                  ? t("not-started", { date: date("d MMMM yyyy").format(edition.startDate) })
                  : t("not-started-undated")}
              </div>
            ) : (
              <>
                <Table className={MANEUVERS_PLAYERS_TABLE_CLASS}>
                  <ManeuversPlayersHead
                    measured={measured}
                    sort={sort}
                    toggle={toggle}
                  />
                  <TableBody>
                    {players.map((row) => (
                      <ManeuversPlayerRow
                        key={row.accountId}
                        region={region}
                        row={row}
                        cutoffPlace={cutoff}
                        ranked={ranked}
                        measured={measured}
                        highlight={row.accountId === own}
                      />
                    ))}
                  </TableBody>
                </Table>
                {position && !ownInView && (
                  <ManeuversOwnRow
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
