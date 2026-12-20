"use client";

import type React from "react";
import Link from "@/components/link";
import { ClanName } from "@/components/entity/clan-name";
import type { OnslaughtClansData } from "@/components/clans/list/onslaught/board";
import { OWN_ROW_CLASS } from "@/components/own-row/style";
import { RankMedal } from "@/components/rank-medal";
import { TableCell, TableRow } from "@/components/ui/table";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { styles } from "@/lib/styles";
import { cn } from "@/lib/utils";
import type { ClanRankBadge } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

export type ClanRow = OnslaughtClansData["clans"][number];

/** The board's table layout, shared with the reader's floating clan row. */
export const ONSLAUGHT_CLANS_TABLE_CLASS = cn(
  "my-0! [&_td]:py-2! [&_th]:whitespace-nowrap",
  "[&_tbody_td:first-child]:pl-4! [&_tbody_td:last-child]:pr-4!",
  "[&_thead_th:first-child]:pl-4! [&_thead_th:last-child>button]:pr-4!",
);

/** One clan of the board: its place, the clan, then its ranked players folded. */
export function OnslaughtClanRowView({
  region,
  row,
  highlight = false,
  rankLabel,
  nameTrailing,
}: {
  region: Region;
  row: ClanRow;
  /** The reader's clan, in place or floating (`OnslaughtClanOwnRow`). */
  highlight?: boolean;
  /** Replaces the printed place, for one too deep for the column. */
  rankLabel?: React.ReactNode;
  /** Sits at the end of the clan cell. */
  nameTrailing?: React.ReactNode;
}) {
  const { num } = useFormat();
  const int = num(INT_FORMAT);
  return (
    <TableRow data-own={highlight || undefined} className={cn(highlight && OWN_ROW_CLASS)}>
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
          // A tag we cannot tie to a clan we track still renders, unlinked: a
          // link to it would land on whichever clan holds the tag today.
          link={row.clan_id != null}
          // Straight to its Onslaught record, as the Maneuvers clan board does.
          href={ROUTES.CLAN_ONSLAUGHT(region, row.tag)}
          clan={{
            tag: row.tag,
            name: row.name,
            color: row.color,
            emblem: row.emblem,
            // The SDK types the board enum as its own string union; it is the
            // same value `ClanRankBadge` holds, so the cast only reconciles the
            // nominal enum, not the data.
            badges: row.badges as ClanRankBadge[] | undefined,
            tournamentWins: row.tournament_wins,
            tournamentFeaturedWins: row.tournament_featured_wins,
            tournamentBestTitle: row.tournament_best_title,
          }}
          trailing={nameTrailing}
        />
      </TableCell>
      <TableCell className="text-right font-semibold tabular-nums">
        {int.format(row.ranked)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {int.format(row.legends)}
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right tabular-nums")}>
        {int.format(row.champions)}
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right tabular-nums")}>
        {int.format(row.avg_rating)}
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right tabular-nums")}>
        {int.format(row.battles)}
      </TableCell>
      <TableCell className={cn(styles.hiddenColumn, "text-right")}>
        <Link
          href={ROUTES.PLAYER_ONSLAUGHT(region, row.best_nickname)}
          className="hover:underline"
        >
          {row.best_nickname}
        </Link>
        <span className="ml-1.5 tabular-nums text-fd-muted-foreground">
          #{int.format(row.best_rank)}
        </span>
      </TableCell>
    </TableRow>
  );
}
