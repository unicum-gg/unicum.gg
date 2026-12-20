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
  STRONGHOLD_TABLE_CLASS,
  StrongholdHead,
  StrongholdRow,
} from "@/components/clans/list/stronghold/table";
import { TooltipProvider } from "@/components/ui/tooltip";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { unicum } from "@/services/sdk";
import type { StrongholdLeaderboardEntry } from "@/services/clans/stronghold-leaderboard";
import type {
  StrongholdPeriod,
  StrongholdSort,
  StrongholdTier,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

/** The reader's clan's place, as `/clans/stronghold/top/me` answers it. */
export type StrongholdOwnPosition = OwnAccount & {
  inClan: boolean;
  clan: StrongholdLeaderboardEntry | null;
  rank: number | null;
  ranked: number;
};

/** The reader's clan's place on the board on screen, fetched in the browser. */
export function useStrongholdPosition(
  region: Region,
  tier: StrongholdTier,
  sort: StrongholdSort,
  period: StrongholdPeriod,
) {
  const { data } = useSWR(
    ["stronghold-top-me", region, tier, sort, period] as const,
    async ([, r, t, s, p]): Promise<StrongholdOwnPosition> => {
      const res = await unicum.region(r).clans.strongholdTopMe({ tier: t, sort: s, period: p });
      return {
        signedIn: res.signed_in,
        accountRegion: res.account_region,
        inClan: res.in_clan,
        clan: res.clan as unknown as StrongholdLeaderboardEntry | null,
        rank: res.rank,
        ranked: res.ranked,
      };
    },
    { revalidateOnFocus: false, keepPreviousData: true },
  );
  return data ?? null;
}

/** The reader's clan's own row at the foot of a Stronghold board. */
export function StrongholdOwnRow({
  region,
  tier,
  sort,
  position,
  onJump,
}: {
  region: Region;
  tier: StrongholdTier;
  sort: StrongholdSort;
  position: StrongholdOwnPosition;
  /** Bring the reader to their clan's row, when the board holds it. */
  onJump?: () => void;
}) {
  const { locale } = useLocale();
  const { t } = useTranslation("components/clans/list/own-row");
  const { clan, rank, ranked } = position;
  return (
    <TooltipProvider delayDuration={150}>
      <OwnRow
        region={region}
        account={position}
        columns={8}
        tableClassName={STRONGHOLD_TABLE_CLASS}
        head={<StrongholdHead tier={tier} sort={sort} onSort={() => {}} ghost />}
        boardHref={(r) => ROUTES.STRONGHOLD(r, tier)}
        signedOut={t("signed-out")}
        notice={
          clan ? undefined : position.inClan ? t("not-on-stronghold-board") : t("clanless")
        }
        onJump={onJump}
      >
        {clan && rank != null && (
          <StrongholdRow
            region={region}
            tier={tier}
            entry={{ ...clan, rank }}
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
    </TooltipProvider>
  );
}
