"use client";

import useSWR from "swr";
import { useLocale } from "@onruntime/translations/react";
import {
  OwnRankSummary,
  OwnRow,
  ownRankLabel,
  type OwnAccount,
} from "@/components/own-row";
import {
  ONSLAUGHT_TABLE_CLASS,
  OnslaughtBoardHead,
} from "@/components/players/list/onslaught/board-head";
import { OnslaughtBoardRow } from "@/components/players/list/onslaught/board-row";
import type {
  OnslaughtRow,
  OnslaughtSortState,
} from "@/components/players/list/onslaught/row";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { numberFormat } from "@/lib/format";
import { unicum } from "@/services/sdk";
import { onslaughtBoardRank } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

/** The reader's place in the standings, as `/players/onslaught/me` answers it. */
export type OnslaughtPosition = OwnAccount & {
  player: OnslaughtRow | null;
  rank: number | null;
  ranked: number;
  /** A place held this season and lost since. */
  lost: { bestRank: number; lastRank: number } | null;
};

/** The reader's place in the season the board shows, fetched in the browser. */
export function useOnslaughtPosition(region: Region, seasonId: string | null) {
  const { data } = useSWR(
    ["players-onslaught-me", region, seasonId] as const,
    async ([, r, season]): Promise<OnslaughtPosition> => {
      const res = await unicum.region(r).players.onslaughtMe(season ?? undefined);
      return {
        signedIn: res.signed_in,
        accountRegion: res.account_region,
        player: res.player as unknown as OnslaughtRow | null,
        rank: res.rank,
        ranked: res.ranked,
        lost: res.lost && { bestRank: res.lost.best_rank, lastRank: res.lost.last_rank },
      };
    },
    { revalidateOnFocus: false, keepPreviousData: true },
  );
  return data ?? null;
}

/**
 * The reader's own row at the foot of the Onslaught standings, drawn by the
 * board's own row and laid out by its own header as a ghost. The place is
 * Wargaming's, so nothing here ranks anything.
 */
export function OnslaughtOwnRow({
  region,
  sort,
  position,
  elitePosition,
  masterPosition,
  seasonOrdinal,
  assetsRef,
  onJump,
}: {
  region: Region;
  sort: OnslaughtSortState;
  position: OnslaughtPosition;
  elitePosition: number | null;
  masterPosition: number | null;
  seasonOrdinal: string | null;
  assetsRef: string | null;
  /** Bring the reader to their row, when the board holds it. */
  onJump?: () => void;
}) {
  const { locale } = useLocale();
  const { t } = useTranslation("components/players/list/onslaught/own-row");
  const format = numberFormat(locale);
  const { player, rank, ranked, lost } = position;
  const notice = player
    ? undefined
    : lost
      ? t("lost", {
          best: format.format(lost.bestRank),
          last: format.format(lost.lastRank),
        })
      : t("not-on-board");
  return (
    <OwnRow
      region={region}
      account={position}
      columns={9}
      tableClassName={ONSLAUGHT_TABLE_CLASS}
      head={<OnslaughtBoardHead sort={sort} setSort={() => {}} ghost />}
      boardHref={ROUTES.PLAYERS_ONSLAUGHT}
      onJump={onJump}
      notice={notice}
    >
      {player && (
        <OnslaughtBoardRow
          region={region}
          row={player}
          tier={onslaughtBoardRank(player.rank, { elitePosition, masterPosition })}
          seasonOrdinal={seasonOrdinal}
          assetsRef={assetsRef}
          highlight
          rankLabel={ownRankLabel(rank, locale)}
          nameTrailing={
            <OwnRankSummary
              rank={rank}
              ranked={ranked}
              locale={locale}
              jumpable={Boolean(onJump)}
            />
          }
        />
      )}
    </OwnRow>
  );
}
