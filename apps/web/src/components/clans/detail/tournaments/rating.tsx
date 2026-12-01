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
import { StandingStat } from "@/components/tournaments/standing-stat";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { styles } from "@/lib/styles";
import { BattleType, COMPETITIVE_CLAN_LINEUP } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import type { ClanTournamentRating } from "./row";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

/**
 * The clan's place on the tournament rating, with the seven players it is the
 * mean of: a clan's figure says nothing until a reader can see whose it is.
 * Absent for a clan with no ranked player; one with a few gets how far it is
 * from a lineup.
 */
export function ClanRatingPanel({
  region,
  tag,
  rating,
}: {
  region: Region;
  tag: string;
  rating: ClanTournamentRating | null | undefined;
}) {
  const { t } = useTranslation("components/clans/detail/tournaments/rating");
  const { t: tGame } = useTranslation("game/vocabulary");
  const { num, date } = useFormat();
  if (!rating) return null;

  const int = num(INT_FORMAT);
  const mode = battleTypeName(BattleType.Onslaught, tGame);
  const { board } = rating;
  const boardHref = `${ROUTES.CLANS_TOURNAMENTS(region)}?q=${encodeURIComponent(tag)}`;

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
                <StandingStat label={t("rating")} value={int.format(board.rating)} />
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
                <StandingStat label={t("ranked-players")} value={int.format(rating.rankedPlayers)} />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-fd-muted-foreground uppercase">
                  {t("lineup", { count: board.lineup.length })}
                </span>
                <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {board.lineup.map((p) => (
                    <span key={p.accountId} className="whitespace-nowrap">
                      <Link
                        href={ROUTES.PLAYER_TOURNAMENTS(region, p.nickname)}
                        className="hover:underline"
                      >
                        {p.nickname}
                      </Link>
                      <span className="ml-1.5 font-semibold tabular-nums">
                        {int.format(p.rating)}
                      </span>
                      <span className="ml-1 tabular-nums text-fd-muted-foreground">
                        #{int.format(p.rank)}
                      </span>
                    </span>
                  ))}
                </span>
              </div>
              <p className={styles.mutedDescription}>
                {t("updated", {
                  count: board.lineup.length,
                  date: date("d MMM yyyy").format(new Date(board.computedAt)),
                })}
              </p>
            </>
          ) : (
            <p className={styles.mutedDescription}>
              {t("unranked", {
                tag,
                count: int.format(rating.rankedPlayers),
                lineup: COMPETITIVE_CLAN_LINEUP,
                mode,
              })}
            </p>
          )}
        </PanelContent>
      </Panel>
    </>
  );
}
