"use client";

import type React from "react";
import useSWR from "swr";
import { useLocale } from "@onruntime/translations/react";
import {
  OwnRankSummary,
  OwnRow,
  ownRankLabel,
  type OwnAccount,
} from "@/components/own-row";
import {
  ONSLAUGHT_CLANS_TABLE_CLASS,
  OnslaughtClanRowView,
  type ClanRow,
} from "@/components/clans/list/onslaught/row";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { unicum } from "@/services/sdk";
import type { Region } from "@unicum.gg/wargaming";

/** The reader's clan's place, as `/clans/onslaught/me` answers it. */
export type OnslaughtClanPosition = OwnAccount & {
  inClan: boolean;
  clan: ClanRow | null;
  rank: number | null;
  ranked: number;
};

/** The reader's clan's place in the season on screen, fetched in the browser. */
export function useOnslaughtClanPosition(region: Region, seasonId: string | null) {
  const { data } = useSWR(
    ["clans-onslaught-me", region, seasonId] as const,
    async ([, r, season]): Promise<OnslaughtClanPosition> => {
      const res = await unicum.region(r).clans.onslaughtMe(season ?? undefined);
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

/**
 * The reader's clan's own row at the foot of the Onslaught clan board. That
 * board lays its table out automatically, so the row takes the board's
 * measured column widths (`alignTo`) rather than a header of its own.
 */
export function OnslaughtClanOwnRow({
  region,
  position,
  alignTo,
  onJump,
}: {
  region: Region;
  position: OnslaughtClanPosition;
  alignTo: React.RefObject<HTMLTableElement | null>;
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
      columns={8}
      tableClassName={ONSLAUGHT_CLANS_TABLE_CLASS}
      alignTo={alignTo}
      boardHref={ROUTES.CLANS_ONSLAUGHT}
      signedOut={t("signed-out")}
      notice={
        clan ? undefined : position.inClan ? t("not-on-onslaught-board") : t("clanless")
      }
      onJump={onJump}
    >
      {clan && (
        <OnslaughtClanRowView
          region={region}
          row={clan}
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
