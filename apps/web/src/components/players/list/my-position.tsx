"use client";

import useSWR from "swr";
import { OwnRankSummary, OwnRow, ownRankLabel } from "@/components/own-row";
import {
  TOP_PLAYERS_TABLE_CLASS,
  TopPlayerRow,
} from "@/components/players/list/top-players-list";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { numberFormat } from "@/lib/format";
import { languageDisplayName } from "@/lib/language-name";
import { unicum } from "@/services/sdk";
import type { TopPlayerByLanguageResult } from "@/services/wargaming/wot/players/top/by-language";
import { toRoman } from "roman-numerals";
import {
  StrongholdPeriod,
  type RatingMetric,
  type TierFloor,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

/** The signed-in reader's place, as `/players/top/me` answers it. */
export type MyPosition = {
  signedIn: boolean;
  accountRegion: string | null;
  player: TopPlayerByLanguageResult | null;
  rank: number | null;
  ranked: number;
  minBattles: number;
};

/**
 * The reader's place on the lifetime board, fetched in the browser: the page is
 * static and shared by everybody, so who is reading it is only known here.
 * Keyed on everything that picks the board (metric, window, tier floor,
 * language), since
 * each one ranks the reader somewhere else.
 */
export function useMyPosition(
  region: Region,
  metric: RatingMetric,
  period: StrongholdPeriod,
  tier: TierFloor,
  language: string | null,
  strict: boolean,
) {
  const { data } = useSWR(
    ["players-top-me", region, metric, period, tier, language, strict] as const,
    async ([, r, m, p, floor, lang, s]): Promise<MyPosition> => {
      const res = await unicum.region(r).players.topMe({
        metric: m,
        period: p,
        min_tier: String(floor) as "6" | "8" | "10",
        ...(lang ? { lang } : {}),
        ...(s ? { strict: "true" as const } : {}),
      });
      return {
        signedIn: res.signed_in,
        accountRegion: res.account_region,
        player: res.player as unknown as TopPlayerByLanguageResult | null,
        rank: res.rank,
        ranked: res.ranked,
        minBattles: res.min_battles,
      };
    },
    { revalidateOnFocus: false, keepPreviousData: true },
  );
  return data ?? null;
}

/**
 * The reader's own row at the foot of the player board, through `OwnRow`: the
 * same columns as every row above it, so they read where they stand without
 * paging to it (and from anywhere: the board stops at a thousand, the place
 * does not).
 */
export function MyPositionRow({
  region,
  metric,
  locale,
  recent,
  period,
  tier,
  language,
  position,
  onJump,
}: {
  region: Region;
  metric: RatingMetric;
  locale: string;
  /** Whether the board prints its 30-day column, which this row must match. */
  recent: boolean;
  period: StrongholdPeriod;
  tier: TierFloor;
  /** The language the board is narrowed to, null for the whole region. */
  language: string | null;
  position: MyPosition;
  /** Bring the reader to their row, when the board holds it. */
  onJump?: () => void;
}) {
  const { t } = useTranslation("components/players/list/my-position");
  const format = numberFormat(locale);
  const { player, rank, ranked, minBattles } = position;
  // No row means the reader is outside the pool the board ranks: a language
  // the board's inference does not give them, a recent window's floor, or an
  // account we never read.
  const notice = player
    ? undefined
    : language
      ? t("not-on-language-board", {
          language: languageDisplayName(language, locale),
          min: format.format(minBattles),
        })
      : period !== StrongholdPeriod.Overall
        ? t("unranked-window", { min: format.format(minBattles), tier: toRoman(tier) })
        : t("untracked");
  return (
    <OwnRow
      region={region}
      account={position}
      columns={recent ? 6 : 5}
      tableClassName={TOP_PLAYERS_TABLE_CLASS}
      boardHref={ROUTES.PLAYERS}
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
      {player && (
        <TopPlayerRow
          region={region}
          row={player}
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
            >
              {rank == null
                ? t("unranked", {
                    battles: format.format(player.battles),
                    min: format.format(minBattles),
                  })
                : undefined}
            </OwnRankSummary>
          }
        />
      )}
    </OwnRow>
  );
}
