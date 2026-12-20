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
  MANEUVERS_PLAYERS_TABLE_CLASS,
  ManeuversPlayerRow,
  ManeuversPlayersHead,
  type PlayerRow,
} from "@/components/players/list/maneuvers/row";
import type { SortState } from "@/components/tanks/sortable-head";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { unicum } from "@/services/sdk";
import type { Region } from "@unicum.gg/wargaming";

/** The reader's place on the player board, as `/maneuvers/me` answers it. */
export type ManeuversPosition = OwnAccount & {
  player: PlayerRow | null;
  rank: number | null;
  ranked: number;
};

/** The reader's place in the edition on screen, fetched in the browser. */
export function useManeuversPosition(region: Region, edition: string | null) {
  const { data } = useSWR(
    ["maneuvers-me", region, edition] as const,
    async ([, r, e]): Promise<ManeuversPosition> => {
      const res = await unicum.region(r).maneuversMe(e ?? undefined);
      return {
        signedIn: res.signed_in,
        accountRegion: res.account_region,
        player: res.player as unknown as PlayerRow | null,
        rank: res.rank,
        ranked: res.ranked,
      };
    },
    { revalidateOnFocus: false, keepPreviousData: true },
  );
  return data ?? null;
}

/** The reader's own row at the foot of a Maneuvers player board. */
export function ManeuversOwnRow({
  region,
  position,
  cutoffPlace,
  measured,
  sort,
  toggle,
  onJump,
}: {
  region: Region;
  position: ManeuversPosition;
  cutoffPlace: number | null;
  measured: boolean;
  sort: SortState;
  toggle: (key: string) => void;
  /** Bring the reader to their row, when the board holds it. */
  onJump?: () => void;
}) {
  const { locale } = useLocale();
  const { t } = useTranslation("components/players/list/maneuvers/own-row");
  const { player, rank, ranked } = position;
  return (
    <OwnRow
      region={region}
      account={position}
      columns={5}
      tableClassName={MANEUVERS_PLAYERS_TABLE_CLASS}
      head={
        <ManeuversPlayersHead measured={measured} sort={sort} toggle={toggle} ghost />
      }
      boardHref={ROUTES.PLAYERS_MANEUVERS}
      onJump={onJump}
      notice={player ? undefined : t("not-on-board")}
    >
      {player && (
        <ManeuversPlayerRow
          region={region}
          row={player}
          cutoffPlace={cutoffPlace}
          ranked={ranked}
          measured={measured}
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
