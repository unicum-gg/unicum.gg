"use client";

import useSWR from "swr";
import {
  OwnRankSummary,
  OwnRow,
  ownRankLabel,
  type OwnAccount,
} from "@/components/own-row";
import {
  TOP_CLANS_TABLE_CLASS,
  TopClanRow,
} from "@/components/clans/list/top-clans-list";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { languageDisplayName } from "@/lib/language-name";
import { unicum } from "@/services/sdk";
import type { TopClanByLanguageResult } from "@/services/wargaming/wot/clans/top/by-language";
import type { RatingMetric } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

/** The reader's clan's place, as `/clans/top/me` answers it. */
export type ClanPosition = OwnAccount & {
  inClan: boolean;
  clan: TopClanByLanguageResult | null;
  rank: number | null;
  ranked: number;
};

/**
 * The reader's clan's place on the clan board, fetched in the browser since the
 * page is static. Keyed on what picks the board: metric, window, language.
 */
export function useClanPosition(
  region: Region,
  metric: RatingMetric,
  period: "overall" | "30d",
  language: string | null,
  strict: boolean,
) {
  const { data } = useSWR(
    ["clans-top-me", region, metric, period, language, strict] as const,
    async ([, r, m, p, lang, s]): Promise<ClanPosition> => {
      const res = await unicum.region(r).clans.topMe({
        metric: m,
        period: p,
        ...(lang ? { lang } : {}),
        ...(s ? { strict: "true" as const } : {}),
      });
      return {
        signedIn: res.signed_in,
        accountRegion: res.account_region,
        inClan: res.in_clan,
        clan: res.clan as unknown as TopClanByLanguageResult | null,
        rank: res.rank,
        ranked: res.ranked,
      };
    },
    { revalidateOnFocus: false, keepPreviousData: true },
  );
  return data ?? null;
}

/** The reader's clan's own row at the foot of the clan board. */
export function ClanOwnRow({
  region,
  metric,
  locale,
  recent,
  language,
  position,
  onJump,
}: {
  region: Region;
  metric: RatingMetric;
  locale: string;
  /** Whether the board prints its 30-day column, which this row must match. */
  recent: boolean;
  language: string | null;
  position: ClanPosition;
  /** Bring the reader to their clan's row, when the board holds it. */
  onJump?: () => void;
}) {
  const { t } = useTranslation("components/clans/list/own-row");
  const { clan, rank, ranked } = position;
  const notice = clan
    ? undefined
    : !position.inClan
      ? t("clanless")
      : language
        ? t("not-on-language-board", { language: languageDisplayName(language, locale) })
        : t("not-on-board");
  return (
    <OwnRow
      region={region}
      account={position}
      columns={recent ? 6 : 5}
      tableClassName={TOP_CLANS_TABLE_CLASS}
      boardHref={ROUTES.CLANS}
      signedOut={t("signed-out")}
      notice={notice}
      onJump={onJump}
      colgroup={
        <>
          <col className="w-12" />
          <col />
          <col className="w-24" />
          <col className="hidden w-24 sm:table-column" />
          <col className="w-24" />
          {recent && <col className="hidden w-24 sm:table-column" />}
        </>
      }
    >
      {clan && (
        <TopClanRow
          region={region}
          row={clan}
          rank={rank}
          metric={metric}
          locale={locale}
          recent={recent}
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
