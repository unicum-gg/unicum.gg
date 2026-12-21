"use client";

import useSWR from "swr";
import { useLocale } from "@onruntime/translations/react";
import type { WnRatingMetric } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import type { TankMarkHolder } from "@/app/api/[region]/tanks/[slug]/mark-holders/schema.api";
import {
  OwnRankSummary,
  OwnRow,
  ownRankLabel,
  type OwnAccount,
} from "@/components/own-row";
import {
  MARK_HOLDERS_TABLE_CLASS,
  MarkHolderRow,
  MarkHoldersHead,
} from "@/components/tanks/detail/marks/holders/row";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { numberFormat } from "@/lib/format";
import { unicum } from "@/services/sdk";

/** The reader's place among a vehicle's mark holders, as `/mark-holders/me` answers it. */
export type TankMarkPosition = OwnAccount & {
  holder: TankMarkHolder | null;
  rank: number | null;
  /** Whether that place is one of the listed rows. */
  listed: boolean;
  ranked: number;
  /** Battles on the vehicle when the reader holds no mark on it. */
  battles: number | null;
};

/** The reader's place among the holders, fetched in the browser: the tank page
 * is static and shared by everybody. */
export function useTankMarkPosition(region: Region, slug: string) {
  const { data } = useSWR(
    ["tank-mark-holders-me", region, slug] as const,
    async ([, r, s]): Promise<TankMarkPosition> => {
      const res = await unicum.region(r).tanks(s).markHoldersMe();
      return {
        signedIn: res.signed_in,
        accountRegion: res.account_region,
        holder: res.holder,
        rank: res.rank,
        listed: res.listed,
        ranked: res.ranked,
        battles: res.battles,
      };
    },
    { revalidateOnFocus: false },
  );
  return data ?? null;
}

/**
 * The reader's own row at the foot of a vehicle's mark holders: at their place
 * however deep, the list stopping at 500 while the holders do not. A reader
 * holding no mark on the vehicle is told so, with the battles they have on it.
 */
export function MarkHoldersOwnRow({
  region,
  slug,
  tankName,
  hasProgress,
  ratings,
  position,
  onJump,
}: {
  region: Region;
  slug: string;
  tankName: string;
  hasProgress: boolean;
  ratings: WnRatingMetric[];
  position: TankMarkPosition;
  /** Bring the reader to their row, when the list holds it. */
  onJump?: () => void;
}) {
  const { locale } = useLocale();
  const { t } = useTranslation("components/tanks/detail/marks/holders/own-row");
  const { holder, rank, ranked, battles } = position;
  const notice = holder
    ? undefined
    : battles != null
      ? t("no-mark", { tank: tankName, battles: numberFormat(locale).format(battles) })
      : t("not-played", { tank: tankName });
  return (
    <OwnRow
      region={region}
      account={position}
      columns={7 + (hasProgress ? 1 : 0) + ratings.length}
      tableClassName={MARK_HOLDERS_TABLE_CLASS}
      head={<MarkHoldersHead hasProgress={hasProgress} ratings={ratings} ghost />}
      boardHref={(r) => `${ROUTES.TANK(r, slug)}/marks`}
      notice={notice}
      onJump={position.listed ? onJump : undefined}
    >
      {holder && (
        <MarkHolderRow
          holder={holder}
          region={region}
          slug={slug}
          hasProgress={hasProgress}
          ratings={ratings}
          highlight
          rankLabel={ownRankLabel(rank, locale)}
          nameTrailing={
            <OwnRankSummary
              rank={rank}
              ranked={ranked}
              locale={locale}
              jumpable={position.listed && Boolean(onJump)}
            />
          }
        />
      )}
    </OwnRow>
  );
}
