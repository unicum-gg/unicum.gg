"use client";

import type React from "react";
import { ClanName } from "@/components/entity/clan-name";
import { RankMedal } from "@/components/rank-medal";
import ROUTES from "@/constants/routes";
import type { ManeuversData } from "@/components/maneuvers/edition-context";
import { FamePoints, FamePointsCell } from "@/components/maneuvers/fame-points";
import { GainCell, MoveCell } from "@/components/maneuvers/columns";
import { OWN_ROW_CLASS, OWN_ROW_GHOST_HEAD } from "@/components/own-row/style";
import { SortableHead, type SortState } from "@/components/tanks/sortable-head";
import {
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { type ClanRankBadge, ManeuversSort } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

export type ClanRow = ManeuversData["clans"][number];

/** The board's table layout, shared with the reader's floating clan row. */
export const MANEUVERS_CLANS_TABLE_CLASS = cn(
  "my-0! table-fixed",
  "[&_td]:min-w-0 [&_td]:py-2!",
  "[&_tbody_td:first-child]:pl-4! [&_tbody_td:last-child]:pr-4!",
  "[&_thead_th:first-child]:pl-4! [&_thead_th:last-child]:pr-4!",
);

/**
 * The clan board's header row. The floating row renders it too, as a ghost,
 * so its columns take the very widths the board's do.
 */
export function ManeuversClansHead({
  measured,
  sort,
  toggle,
  ghost = false,
}: {
  /** Whether the 24h columns are drawn. */
  measured: boolean;
  sort: SortState;
  toggle: (key: string) => void;
  /** Render as the floating row's invisible layout header. */
  ghost?: boolean;
}) {
  const { t } = useTranslation("components/clans/list/maneuvers/view");
  const { t: tCols } = useTranslation("components/maneuvers/columns");
  return (
    <TableHeader {...(ghost ? OWN_ROW_GHOST_HEAD : {})}>
      <TableRow>
        <TableHead className="w-16 text-center!">{t("place")}</TableHead>
        <TableHead>{t("clan")}</TableHead>
        <SortableHead
          col={ManeuversSort.FamePoints}
          state={sort}
          onToggle={toggle}
          align="end"
          headClassName="w-40"
        >
          {t("fame-points")}
        </SortableHead>
        {measured ? (
          <>
            <SortableHead
              col={ManeuversSort.Gain}
              state={sort}
              onToggle={toggle}
              align="end"
              headClassName="w-24"
              tooltip={tCols("gain-hint")}
            >
              {tCols("gain")}
            </SortableHead>
            <SortableHead
              col={ManeuversSort.Move}
              state={sort}
              onToggle={toggle}
              align="end"
              headClassName="w-24"
              tooltip={tCols("move-hint")}
            >
              {tCols("move")}
            </SortableHead>
          </>
        ) : null}
      </TableRow>
    </TableHeader>
  );
}

/** One standings row: medal or place, the clan with its emblem, coloured tag and
 * placing crests, then the Fame Points it ranks on. */
export function ManeuversClanRow({
  region,
  row,
  cutoffPlace,
  ranked,
  measured,
  highlight = false,
  rankLabel,
  nameTrailing,
}: {
  region: Region;
  row: ClanRow;
  cutoffPlace: number | null;
  ranked: number;
  measured: boolean;
  /** The reader's clan, in place or floating (`ManeuversClanOwnRow`). */
  highlight?: boolean;
  /** Replaces the printed place, for one too deep for the column. */
  rankLabel?: React.ReactNode;
  nameTrailing?: React.ReactNode;
}) {
  return (
    <TableRow
      data-own={highlight || undefined}
      className={cn(
        cutoffPlace != null && row.place > cutoffPlace && "text-muted-foreground",
        highlight && OWN_ROW_CLASS,
      )}
    >
      <TableCell
        className={cn(
          "text-center tabular-nums",
          highlight ? "font-semibold text-brand-strong" : "text-muted-foreground",
        )}
      >
        {rankLabel ??
          (row.place <= 3 ? (
            <RankMedal rank={row.place as 1 | 2 | 3} className="mx-auto" />
          ) : (
            row.place
          ))}
      </TableCell>
      <TableCell>
        <ClanName
          region={region}
          showEmblem
          showName
          // Straight to its Maneuvers record rather than the overview, as the
          // player board does for players.
          href={row.tag ? ROUTES.CLAN_MANEUVERS(region, row.tag) : undefined}
          clan={{
            // The board keyed the clan on its id; a tag it never read falls back
            // to that so the row still links.
            tag: row.tag ?? String(row.clanId),
            name: row.name,
            color: row.color,
            emblem: row.emblem,
            // The SDK types the board enum as its own string union; it is the
            // same value `ClanRankBadge` holds, so the cast only reconciles the
            // nominal enum, not the data.
            badges: row.badges as ClanRankBadge[] | undefined,
          }}
          trailing={nameTrailing}
        />
      </TableCell>
      <FamePointsCell place={row.place} ranked={ranked}>
        <FamePoints value={row.famePoints} />
      </FamePointsCell>
      {measured ? (
        <>
          <GainCell value={row.gain24h} />
          <MoveCell value={row.placeChange24h} measured />
        </>
      ) : null}
    </TableRow>
  );
}
