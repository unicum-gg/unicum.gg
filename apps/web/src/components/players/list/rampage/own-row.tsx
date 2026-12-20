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
  RAMPAGE_TABLE_CLASS,
  RampageBoardHead,
  RampageBoardRow,
  type RampageRow,
} from "@/components/players/list/rampage/row";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { unicum } from "@/services/sdk";
import type { RampageSort } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

/** The reader's place on the Rampage board, as `/players/rampage/me` answers it. */
export type RampagePosition = OwnAccount & {
  player: RampageRow | null;
  rank: number | null;
  ranked: number;
};

/** The reader's place under the column the board is sorted by, fetched in the browser. */
export function useRampagePosition(region: Region, sort: RampageSort) {
  const { data } = useSWR(
    ["players-rampage-me", region, sort] as const,
    async ([, r, s]): Promise<RampagePosition> => {
      const res = await unicum.region(r).players.rampageMe(s);
      return {
        signedIn: res.signed_in,
        accountRegion: res.account_region,
        player: res.player as unknown as RampageRow | null,
        rank: res.rank,
        ranked: res.ranked,
      };
    },
    { revalidateOnFocus: false, keepPreviousData: true },
  );
  return data ?? null;
}

/** The reader's own row at the foot of the Rampage board. */
export function RampageOwnRow({
  region,
  sort,
  position,
  onJump,
}: {
  region: Region;
  sort: RampageSort;
  position: RampagePosition;
  /** Bring the reader to their row, when the board holds it. */
  onJump?: () => void;
}) {
  const { locale } = useLocale();
  const { t } = useTranslation("components/players/list/rampage/own-row");
  const { player, rank, ranked } = position;
  return (
    <OwnRow
      region={region}
      account={position}
      columns={7}
      tableClassName={RAMPAGE_TABLE_CLASS}
      head={<RampageBoardHead sort={sort} onSort={() => {}} ghost />}
      boardHref={ROUTES.PLAYERS_RAMPAGE}
      onJump={onJump}
      notice={player ? undefined : t("not-on-board")}
    >
      {player && (
        <RampageBoardRow
          region={region}
          row={player}
          rank={rank}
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
