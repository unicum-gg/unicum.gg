"use client";

import Link from "@/components/link";
import { battleTypeName } from "@/components/game-name";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelSeparator,
  PanelTitle,
} from "@/components/panel";
import { RatingReliabilityCells } from "@/components/tournaments/rating-reliability";
import { StandingStat } from "@/components/tournaments/standing-stat";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { styles } from "@/lib/styles";
import {
  BattleType,
  COMPETITIVE_ACTIVE_DAYS,
  COMPETITIVE_MIN_MATCHES,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import type { PlayerTournamentRating } from "./row";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;
const PCT_FORMAT = { style: "percent", maximumFractionDigits: 0 } as const;
const DAY_MS = 86_400_000;

/**
 * The player's place on the tournament rating, above their record. Absent for
 * a player who never played a decided 7v7 Onslaught match and on a server with
 * no rating; an unranked player who has played gets the reason instead, since
 * "not on the board" with no why reads as a bug.
 */
export function PlayerRatingPanel({
  region,
  nickname,
  rating,
}: {
  region: Region;
  nickname: string;
  rating: PlayerTournamentRating | null | undefined;
}) {
  const { t } = useTranslation("components/players/detail/tournaments/rating");
  const { t: tGame } = useTranslation("game/vocabulary");
  const { num, date } = useFormat();
  if (!rating) return null;

  const int = num(INT_FORMAT);
  const day = date("d MMM yyyy");
  const mode = battleTypeName(BattleType.Onslaught, tGame);
  const { board } = rating;
  const boardHref = `${ROUTES.PLAYERS_TOURNAMENTS(region)}?q=${encodeURIComponent(nickname)}`;

  return (
    <>
      <PanelSeparator />
      <Panel>
        <PanelHeader
          screenLines={false}
          className="flex flex-wrap items-center justify-between gap-2 border-b border-fd-border"
        >
          <PanelTitle>{t("title", { mode })}</PanelTitle>
          <Link href={boardHref} className="text-xs text-fd-muted-foreground hover:underline">
            {t("see-board")}
          </Link>
        </PanelHeader>
        <PanelContent className="flex flex-col gap-3">
          {board ? (
            <>
              <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
                <StandingStat label={t("rating")} value={int.format(board.rating)}>
                  <RatingReliabilityCells matches={board.matches} />
                </StandingStat>
                <StandingStat
                  label={t("rank")}
                  value={
                    <Link href={boardHref} className="hover:underline">
                      {t("rank-of", {
                        rank: int.format(board.rank),
                        of: int.format(board.of),
                      })}
                    </Link>
                  }
                />
                <StandingStat label={t("peak")} value={int.format(board.peak)} />
                <StandingStat label={t("matches")} value={int.format(board.matches)} />
                <StandingStat
                  label={t("win-rate")}
                  value={num(PCT_FORMAT).format(board.matches > 0 ? board.wins / board.matches : 0)}
                />
              </div>
              <p className={styles.mutedDescription}>
                {t("updated", { date: day.format(new Date(board.computedAt)) })}
              </p>
            </>
          ) : (
            <p className={styles.mutedDescription}>{unrankedReason()}</p>
          )}
        </PanelContent>
      </Panel>
    </>
  );

  function unrankedReason(): string {
    if (rating!.matches < COMPETITIVE_MIN_MATCHES) {
      return t("unranked-matches", {
        matches: int.format(rating!.matches),
        min: COMPETITIVE_MIN_MATCHES,
        mode,
      });
    }
    const last = rating!.lastMatchAt ? new Date(rating!.lastMatchAt).getTime() : 0;
    if (Date.now() - last > COMPETITIVE_ACTIVE_DAYS * DAY_MS) {
      return t("unranked-inactive", {
        date: day.format(new Date(last)),
        days: COMPETITIVE_ACTIVE_DAYS,
      });
    }
    return t("unranked-pending");
  }
}
