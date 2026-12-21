"use client";

import type React from "react";
import useSWR from "swr";
import { useLocale } from "@onruntime/translations/react";
import type { WnRatingMetric } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import {
  OwnRankSummary,
  OwnRow,
  ownRankLabel,
  type OwnAccount,
} from "@/components/own-row";
import {
  TOP_TANK_PLAYERS_TABLE_CLASS,
  TankTopPlayerRow,
} from "@/components/tanks/detail/performances/top-players";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { numberFormat } from "@/lib/format";
import { unicum } from "@/services/sdk";

type OwnTankRecord = NonNullable<
  Awaited<ReturnType<ReturnType<ReturnType<typeof unicum.region>["tanks"]>["topPlayersMe"]>>["player"]
>;

/** The reader's line under a vehicle's top players, as `/top-players/me` answers it. */
export type TankBoardPosition = OwnAccount & {
  player: OwnTankRecord | null;
  ranks: { [M in WnRatingMetric]: number | null };
  ranked: number;
  minBattles: number;
  boardSize: number;
};

/** The reader's record on the vehicle, fetched in the browser: the tank page is
 * static and shared by everybody, so who is reading it is only known here. */
export function useTankBoardPosition(region: Region, slug: string) {
  const { data } = useSWR(
    ["tank-top-players-me", region, slug] as const,
    async ([, r, s]): Promise<TankBoardPosition> => {
      const res = await unicum.region(r).tanks(s).topPlayersMe();
      return {
        signedIn: res.signed_in,
        accountRegion: res.account_region,
        player: res.player,
        ranks: res.ranks,
        ranked: res.ranked,
        minBattles: res.min_battles,
        boardSize: res.board_size,
      };
    },
    { revalidateOnFocus: false },
  );
  return data ?? null;
}

/**
 * The reader's own row at the foot of a vehicle's top players: their career on
 * it, live, under the metric the board is showing. The board keeps its top
 * thirty, so a reader past it reads their figures and where the board stops
 * rather than a place nobody computed.
 */
export function TankTopPlayersOwnRow({
  region,
  slug,
  tankName,
  metric,
  position,
  alignTo,
  onJump,
}: {
  region: Region;
  slug: string;
  tankName: string;
  metric: WnRatingMetric;
  position: TankBoardPosition;
  /** The board on display, whose column widths the row copies. */
  alignTo: React.RefObject<HTMLTableElement | null>;
  /** Bring the reader to their row, when the board holds it. */
  onJump?: () => void;
}) {
  const { locale } = useLocale();
  const { t } = useTranslation("components/tanks/detail/performances/top-players/own-row");
  const format = numberFormat(locale);
  const { player, ranks, ranked, minBattles, boardSize } = position;
  const rank = ranks[metric];
  const notice = !player
    ? t("untracked")
    : player.battles === 0
      ? t("not-played", { tank: tankName })
      : undefined;
  return (
    <OwnRow
      region={region}
      account={position}
      columns={6}
      tableClassName={TOP_TANK_PLAYERS_TABLE_CLASS}
      alignTo={alignTo}
      boardHref={(r) => `${ROUTES.TANK(r, slug)}/performances`}
      notice={notice}
      onJump={rank != null ? onJump : undefined}
    >
      {player && player.battles > 0 && (
        <TankTopPlayerRow
          region={region}
          player={{ ...player, value: player[metric] }}
          rank={rank}
          metric={metric}
          highlight
          rankLabel={ownRankLabel(rank, locale)}
          nameTrailing={
            <OwnRankSummary
              rank={rank}
              ranked={ranked}
              locale={locale}
              jumpable={rank != null && Boolean(onJump)}
            >
              {rank != null
                ? undefined
                : player.battles < minBattles
                  ? t("under-floor", {
                      battles: format.format(player.battles),
                      min: format.format(minBattles),
                    })
                  : t("off-board", { size: format.format(boardSize) })}
            </OwnRankSummary>
          }
        />
      )}
    </OwnRow>
  );
}
