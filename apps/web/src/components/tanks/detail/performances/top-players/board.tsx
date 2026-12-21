"use client";

import { useCallback, useMemo, useRef } from "react";
import { RATING_METRIC_LABEL, WN_RATING_METRICS } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import type { TopTankPlayersByMetric } from "@unicum.gg/core/wargaming/wot/players/top/by-tank";
import { useOwnRowInView } from "@/components/own-row/in-view";
import { jumpToOwnRow } from "@/components/own-row/jump";
import { TankTopPlayers } from "@/components/tanks/detail/performances/top-players";
import {
  TankTopPlayersOwnRow,
  useTankBoardPosition,
} from "@/components/tanks/detail/performances/top-players/own-row";
import { useRatingMetric } from "@/hooks/use-rating-metric";

/**
 * A vehicle's top players, one board per WN rating (the page's CSS shows the
 * reader's), with the reader's own row highlighted on them and floating under
 * them.
 */
export function TankTopPlayersBoards({
  region,
  slug,
  tankName,
  topByMetric,
  twinNames,
  floating = true,
}: {
  region: Region;
  slug: string;
  tankName: string;
  topByMetric: TopTankPlayersByMetric;
  twinNames?: Record<number, string>;
  /** Whether the reader's row floats under the boards: not on the reading
   * across twins, whose places this endpoint does not rank. */
  floating?: boolean;
}) {
  const { wnMetric } = useRatingMetric();
  const position = useTankBoardPosition(region, slug);
  const own = position?.player?.account_id ?? null;
  const rank = floating ? (position?.ranks[wnMetric] ?? null) : null;
  // Shown until the reader's row is on screen, not merely on the board.
  const ownInView = useOwnRowInView(rank != null, `${wnMetric}:${rank}`);
  // The whole board is one page, so the row is already there to scroll to.
  const onJump = useCallback(() => jumpToOwnRow(() => {}), []);
  // The floating row's columns are copied from the board on display: three
  // are drawn, one per metric, and only the picked one has widths to read.
  const boards = useRef<HTMLDivElement>(null);
  const shown = useMemo(
    () => ({
      get current() {
        return (
          [...(boards.current?.querySelectorAll("table") ?? [])].find(
            (table) => table.getClientRects().length > 0,
          ) ?? null
        );
      },
    }),
    [],
  );
  return (
    <>
      <div ref={boards}>
        {WN_RATING_METRICS.map((m) => (
          <div key={m} data-rating-wn-col={m}>
            <TankTopPlayers
              players={topByMetric[m]}
              metric={m}
              metricLabel={RATING_METRIC_LABEL[m]}
              region={region}
              twinNames={twinNames}
              ownId={own}
            />
          </div>
        ))}
      </div>
      {floating && position && !ownInView && (
        <TankTopPlayersOwnRow
          // Remounted with the metric, so the widths are read off the board
          // now on display.
          key={wnMetric}
          alignTo={shown}
          region={region}
          slug={slug}
          tankName={tankName}
          metric={wnMetric}
          position={position}
          onJump={onJump}
        />
      )}
    </>
  );
}
