"use client";

import type React from "react";

import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { GlossaryLabel } from "@/components/glossary/label";
import { PlayerName } from "@/components/entity/player-name";
import { identityFromRow } from "@/components/entity/player-identity";
import { RankMedal } from "@/components/rank-medal";
import { RatingMetric, ratingColorClass } from "@unicum.gg/shared";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { OWN_ROW_CLASS, OWN_ROW_GHOST_HEAD } from "@/components/own-row/style";
import type { TopTankPlayer } from "@unicum.gg/core/wargaming/wot/players/top/by-tank";
import { Region } from "@unicum.gg/wargaming";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;
const PCT_FORMAT = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
} as const;

export function TankTopPlayers(
  props:
    | { loading: true }
    | {
        players: TopTankPlayer[];
        metric: RatingMetric;
        metricLabel: string;
        region: Region;
        /** The twins' names by id, on a board read across them, so a row
         * earned on one of them says which. */
        twinNames?: Record<number, string>;
        /** The signed-in reader's account, whose row the board highlights. */
        ownId?: number | null;
      },
) {
  const { t } = useTranslation("components/tanks/detail/performances/top-players/index");
  if ("loading" in props) return <TopPlayersSkeleton />;
  const { players, metric, metricLabel, region, twinNames, ownId } = props;
  if (players.length === 0) {
    return (
      <div className="border-t border-fd-border p-6 text-center text-sm text-fd-muted-foreground">
        {t("no-ranked-players-on-this")}</div>
    );
  }
  return (
    <Table className={TOP_TANK_PLAYERS_TABLE_CLASS}>
      <TankTopPlayersHead metricLabel={metricLabel} />
      <TableBody>
        {players.map((p, i) => (
          <TankTopPlayerRow
            key={p.account_id}
            player={p}
            rank={i + 1}
            region={region}
            metric={metric}
            highlight={ownId != null && p.account_id === ownId}
            twinName={
              p.tank_id != null ? twinNames?.[p.tank_id] : undefined
            }
          />
        ))}
      </TableBody>
    </Table>
  );
}

/** The board's table class, shared with the floating row under it. */
export const TOP_TANK_PLAYERS_TABLE_CLASS = "mb-px! [&_tr]:h-11";

/** The board's header. `ghost` draws it invisible, to lay the floating row's
 * columns out as the board's are (see `OWN_ROW_GHOST_HEAD`). */
export function TankTopPlayersHead({
  metricLabel,
  ghost = false,
}: {
  metricLabel: string;
  ghost?: boolean;
}) {
  const { t } = useTranslation("components/tanks/detail/performances/top-players/index");
  return (
    <TableHeader {...(ghost ? OWN_ROW_GHOST_HEAD : {})}>
      <TableRow>
        <TableHead className="w-12 whitespace-nowrap px-4! text-center!">
          #
        </TableHead>
        <TableHead>{t("player")}</TableHead>
        <TableHead className="hidden w-24 text-right! sm:table-cell">
          <GlossaryLabel>{t("battles")}</GlossaryLabel>
        </TableHead>
        <TableHead className="hidden w-24 text-right! md:table-cell">
          <GlossaryLabel>{t("avg-dmg")}</GlossaryLabel>
        </TableHead>
        <TableHead className="hidden w-20 text-right! md:table-cell">
          <GlossaryLabel>{t("wr")}</GlossaryLabel>
        </TableHead>
        <TableHead className="w-24 pr-4 text-right!">
          <GlossaryLabel label={metricLabel}>{metricLabel}</GlossaryLabel>
        </TableHead>
      </TableRow>
    </TableHeader>
  );
}

/**
 * One board row. The floating row is this row with the reader's own record:
 * `rank` null when they are not on the board, `value` null when the vehicle
 * has no expected values for the metric.
 */
export function TankTopPlayerRow({
  player,
  rank,
  region,
  metric,
  twinName,
  highlight = false,
  rankLabel,
  nameTrailing,
}: {
  player: Omit<TopTankPlayer, "value"> & { value: number | null };
  rank: number | null;
  region: Region;
  metric: RatingMetric;
  /** The twin this row was earned on, when it is not the page's vehicle. */
  twinName?: string;
  /** The reader's own row, on the board and floating under it. */
  highlight?: boolean;
  /** Replaces the rank cell's content. */
  rankLabel?: React.ReactNode;
  /** After the name, in place of the twin's. */
  nameTrailing?: React.ReactNode;
}) {
  const { num } = useFormat();
  const colorClass =
    player.value != null ? ratingColorClass(metric, player.value) : undefined;
  return (
    <TableRow data-own={highlight || undefined} className={cn(highlight && OWN_ROW_CLASS)}>
      <TableCell
        className={cn(
          "px-2! text-center font-mono tabular-nums",
          highlight ? "font-semibold text-brand-strong" : "text-muted-foreground",
        )}
      >
        {rankLabel ??
          (rank == null ? (
            "–"
          ) : rank === 1 || rank === 2 || rank === 3 ? (
            <RankMedal rank={rank} className="mx-auto" />
          ) : (
            rank
          ))}
      </TableCell>
      <TableCell className="min-w-0">
        <PlayerName
          region={region}
          player={identityFromRow(player)}
          trailing={
            nameTrailing ??
            (twinName ? (
              <span className="truncate text-xs text-fd-muted-foreground">
                {twinName}
              </span>
            ) : undefined)
          }
        />
      </TableCell>
      <TableCell className="hidden text-right tabular-nums text-muted-foreground sm:table-cell">
        {num(INT_FORMAT).format(player.battles)}
      </TableCell>
      <TableCell className="hidden text-right tabular-nums text-muted-foreground md:table-cell">
        {num(INT_FORMAT).format(player.avg_damage)}
      </TableCell>
      <TableCell className="hidden text-right tabular-nums text-muted-foreground md:table-cell">
        {num(PCT_FORMAT).format(player.winrate)}%
      </TableCell>
      <TableCell
        className={cn("pr-4 text-right font-semibold tabular-nums", colorClass)}
      >
        {player.value != null ? num(INT_FORMAT).format(player.value) : "—"}
      </TableCell>
    </TableRow>
  );
}

/** The loading twin: the same h-11 table with the real headers and 10
 * placeholder rows, mirroring the responsive column visibility. */
function TopPlayersSkeleton() {
  const { t } = useTranslation("components/tanks/detail/performances/top-players/index");
  return (
    <Table className="mb-px! [&_tr]:h-11">
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 whitespace-nowrap px-4! text-center!">
            #
          </TableHead>
          <TableHead>{t("player")}</TableHead>
          <TableHead className="hidden w-24 text-right! sm:table-cell">
            {t("battles")}</TableHead>
          <TableHead className="hidden w-24 text-right! md:table-cell">
            {t("avg-dmg")}</TableHead>
          <TableHead className="hidden w-20 text-right! md:table-cell">
            {t("wr")}</TableHead>
          <TableHead className="w-24 pr-4 text-right!">{t("rating")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: 25 }, (_, i) => (
          <TableRow key={i}>
            <TableCell className="px-2! text-center">
              <Skeleton className="mx-auto h-4 w-4" />
            </TableCell>
            <TableCell className="min-w-0">
              <Skeleton className="h-4 w-40 max-w-full" />
            </TableCell>
            <TableCell className="hidden text-right sm:table-cell">
              <Skeleton className="ml-auto h-4 w-12" />
            </TableCell>
            <TableCell className="hidden text-right md:table-cell">
              <Skeleton className="ml-auto h-4 w-12" />
            </TableCell>
            <TableCell className="hidden text-right md:table-cell">
              <Skeleton className="ml-auto h-4 w-10" />
            </TableCell>
            <TableCell className="pr-4 text-right">
              <Skeleton className="ml-auto h-4 w-12" />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
