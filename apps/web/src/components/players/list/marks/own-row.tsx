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
  MARKS_TABLE_CLASS,
  MarksBoardHead,
  MarksBoardRow,
  type MarksRow,
} from "@/components/players/list/marks/row";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { unicum } from "@/services/sdk";
import type { Region } from "@unicum.gg/wargaming";

/** The reader's place on the marks board, as `/players/marks/me` answers it. */
export type MarksPosition = OwnAccount & {
  player: MarksRow | null;
  rank: number | null;
  ranked: number;
};

/**
 * The reader's place on the marks board, fetched in the browser since the page
 * is static. Keyed on what picks the board (the sort column and the language),
 * each of which ranks the reader somewhere else.
 */
export function useMarksPosition(
  region: Region,
  sort: string,
  language: string | null,
  strict: boolean,
) {
  const { data } = useSWR(
    ["players-marks-me", region, sort, language, strict] as const,
    async ([, r, s, lang, st]): Promise<MarksPosition> => {
      const res = await unicum.region(r).players.marksMe({
        sort: s,
        ...(lang ? { lang } : {}),
        ...(st ? { strict: "true" as const } : {}),
      });
      return {
        signedIn: res.signed_in,
        accountRegion: res.account_region,
        player: res.player as unknown as MarksRow | null,
        rank: res.rank,
        ranked: res.ranked,
      };
    },
    { revalidateOnFocus: false, keepPreviousData: true },
  );
  return data ?? null;
}

/**
 * The reader's own row at the foot of the marks board, drawn by the board's own
 * row component, its columns laid out by the board's own header as a ghost
 * (the rating columns are hidden by metric, which a `colgroup` cannot follow).
 */
export function MarksOwnRow({
  region,
  tiers,
  sort,
  position,
  onJump,
}: {
  region: Region;
  tiers: number[];
  sort: string;
  position: MarksPosition;
  /** Bring the reader to their row, when the board holds it. */
  onJump?: () => void;
}) {
  const { locale } = useLocale();
  const { t } = useTranslation("components/players/list/marks/own-row");
  const { player, rank, ranked } = position;
  return (
    <OwnRow
      region={region}
      account={position}
      // Wide enough to span every column the board can draw.
      columns={64}
      tableClassName={MARKS_TABLE_CLASS}
      head={<MarksBoardHead tiers={tiers} sort={sort} onSort={() => {}} ghost />}
      boardHref={ROUTES.PLAYERS_MARKS}
      onJump={onJump}
      notice={player ? undefined : t("not-on-board")}
    >
      {player && (
        <MarksBoardRow
          region={region}
          row={player}
          rank={rank}
          tiers={tiers}
          sort={sort}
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
