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
  MANEUVERS_CLANS_TABLE_CLASS,
  ManeuversClanRow,
  ManeuversClansHead,
  type ClanRow,
} from "@/components/clans/list/maneuvers/row";
import type { SortState } from "@/components/tanks/sortable-head";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { unicum } from "@/services/sdk";
import type { Region } from "@unicum.gg/wargaming";

/** The reader's clan's place, as `/maneuvers/clans/me` answers it. */
export type ManeuversClanPosition = OwnAccount & {
  inClan: boolean;
  clan: ClanRow | null;
  rank: number | null;
  ranked: number;
};

/** The reader's clan's place in the edition on screen, fetched in the browser. */
export function useManeuversClanPosition(region: Region, edition: string | null) {
  const { data } = useSWR(
    ["maneuvers-clans-me", region, edition] as const,
    async ([, r, e]): Promise<ManeuversClanPosition> => {
      const res = await unicum.region(r).maneuversClansMe(e ?? undefined);
      return {
        signedIn: res.signed_in,
        accountRegion: res.account_region,
        inClan: res.in_clan,
        clan: res.clan as unknown as ClanRow | null,
        rank: res.rank,
        ranked: res.ranked,
      };
    },
    { revalidateOnFocus: false, keepPreviousData: true },
  );
  return data ?? null;
}

/** The reader's clan's own row at the foot of a Maneuvers clan board. */
export function ManeuversClanOwnRow({
  region,
  position,
  cutoffPlace,
  measured,
  sort,
  toggle,
  onJump,
}: {
  region: Region;
  position: ManeuversClanPosition;
  cutoffPlace: number | null;
  measured: boolean;
  sort: SortState;
  toggle: (key: string) => void;
  /** Bring the reader to their clan's row, when the board holds it. */
  onJump?: () => void;
}) {
  const { locale } = useLocale();
  const { t } = useTranslation("components/clans/list/own-row");
  const { clan, rank, ranked } = position;
  return (
    <OwnRow
      region={region}
      account={position}
      columns={5}
      tableClassName={MANEUVERS_CLANS_TABLE_CLASS}
      head={<ManeuversClansHead measured={measured} sort={sort} toggle={toggle} ghost />}
      boardHref={ROUTES.CLANS_MANEUVERS}
      signedOut={t("signed-out")}
      notice={
        clan ? undefined : position.inClan ? t("not-on-maneuvers-board") : t("clanless")
      }
      onJump={onJump}
    >
      {clan && (
        <ManeuversClanRow
          region={region}
          row={clan}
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
