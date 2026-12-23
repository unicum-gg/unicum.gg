"use client";

import {
  LanguageSource,
  RATING_COLOR_CLASS,
  winrateColor,
  type RecruitmentFit,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import { REGION_WOT_HOST } from "@unicum.gg/wargaming";
import { ClanName } from "@/components/entity/clan-name";
import { identityFromRow } from "@/components/entity/player-identity";
import { PlayerName } from "@/components/entity/player-name";
import { LanguageFlags } from "@/components/language-flags";
import { Hint } from "@/components/hint";
import { FitCell } from "@/components/recruitment/fit-cell";
import {
  RatingCells,
  RatingHeads,
  RecentRatingCells,
  RecentRatingHeads,
  type RecentRatingRow,
} from "@/components/recruitment/rating-cells";
import { RelativeTime } from "@/components/relative-time";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

const INT = { maximumFractionDigits: 0 } as const;
const PCT = { style: "percent", maximumFractionDigits: 1 } as const;

/** One player as `/players/clanless` answers it. */
export type ClanlessRow = RecentRatingRow & {
  account_id: number;
  nickname: string;
  battles: number;
  battles_30d: number | null;
  winrate: number | null;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  pr: number | null;
  wtr: number | null;
  last_battle_at: string | null;
  languages: string[];
  last_clan_tag: string | null;
  last_clan_color?: string | null;
  last_clan_left_at: string | null;
  skirmish_battles?: number;
  advances_battles?: number;
  clan_wars_battles?: number;
  fit: RecruitmentFit | null;
};

/** Career battles in the three clan modes, summed. */
export function clanBattles(r: ClanlessRow): number {
  return (
    (r.skirmish_battles ?? 0) +
    (r.advances_battles ?? 0) +
    (r.clan_wars_battles ?? 0)
  );
}

/**
 * The clanless board's rows, drawn by the board and by the preview under the
 * sign-in offer, which has to look exactly like what signing in gets.
 */
export function ClanlessTable({
  region,
  rows,
  ranked,
  firstRank,
  loading = false,
}: {
  region: Region;
  rows: ClanlessRow[];
  /** Whether the Fit column is drawn. */
  ranked: boolean;
  firstRank: number;
  loading?: boolean;
}) {
  const { num } = useFormat();
  const { t } = useTranslation("components/players/list/clanless/board");
  // The modes' names are Wargaming's, already written down per language.
  const { t: tGame } = useTranslation("game/vocabulary");
  return (
    <Table
      aria-busy={loading}
      className={cn(
        "my-0! table-fixed transition-opacity",
        loading && "opacity-60",
        "[&_td]:min-w-0 [&_td]:py-2!",
        "[&_tbody_td:first-child]:pl-4! [&_tbody_td:last-child]:pr-4!",
        "[&_thead_th:first-child]:pl-4! [&_thead_th:last-child]:pr-4!",
      )}
    >
      <TableHeader>
        <TableRow>
          <TableHead className="w-12 text-center!">#</TableHead>
          <TableHead>{t("player")}</TableHead>
          {/* Right beside the name when the list is ranked for the reader's
              clan: it is the column the ranking is about, and at the far end
              of thirteen it was the one a recruiter had to hunt for. */}
          {ranked && <TableHead className="w-32 text-right!">{t("fit")}</TableHead>}
          <TableHead className="hidden w-32 lg:table-cell">
            {t("previously-in")}
          </TableHead>
          <TableHead className="hidden w-44 text-right! md:table-cell">
            {t("left-clan")}
          </TableHead>
          <TableHead className="hidden w-24 text-right! 2xl:table-cell">
            {t("battles")}
          </TableHead>
          <TableHead className="w-28 text-right!">{t("battles-30d")}</TableHead>
          <TableHead className="hidden w-28 text-right! sm:table-cell">
            {t("clan-battles")}
          </TableHead>
          <RatingHeads />
          <RecentRatingHeads
            className="hidden sm:table-cell"
            label={(metric) => t("rating-30d", { metric })}
          />
          <TableHead className="hidden w-20 text-right! sm:table-cell">
            {t("wr")}
          </TableHead>
          <TableHead className="hidden w-36 text-right! 2xl:table-cell">
            {t("last-battle")}
          </TableHead>
          <TableHead className="w-10">
            <span className="sr-only">{t("portal")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r, i) => (
          <TableRow key={r.account_id}>
            <TableCell className="text-center text-muted-foreground tabular-nums">
              {firstRank + i}
            </TableCell>
            <TableCell>
              <span className="flex items-center gap-1.5">
                <PlayerName
                  region={region}
                  player={identityFromRow(r)}
                  href={ROUTES.PLAYER(region, r.nickname)}
                />
                {r.languages.length > 0 && (
                  <span className="ml-auto hidden h-4 shrink-0 sm:inline-flex">
                    <LanguageFlags
                      languages={r.languages}
                      source={LanguageSource.Inferred}
                      size="s"
                      region={region}
                      link={false}
                    />
                  </span>
                )}
              </span>
            </TableCell>
            {ranked && <FitCell fit={r.fit} />}
            <TableCell className="hidden lg:table-cell">
              {r.last_clan_tag ? (
                <ClanName
                  region={region}
                  clan={{ tag: r.last_clan_tag, color: r.last_clan_color }}
                  size={12}
                />
              ) : (
                "—"
              )}
            </TableCell>
            <TableCell className="hidden truncate text-right whitespace-nowrap md:table-cell">
              {/* How long they have been without a clan, which is what a
                  recruiter reads first: a week is a player between clans, two
                  years is a player who plays alone. */}
              {r.last_clan_left_at ? (
                <RelativeTime date={new Date(r.last_clan_left_at)} />
              ) : (
                <span className="text-muted-foreground">{t("never-in-clan")}</span>
              )}
            </TableCell>
            <TableCell className="hidden text-right text-muted-foreground tabular-nums 2xl:table-cell">
              {num(INT).format(r.battles)}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {r.battles_30d == null ? "—" : num(INT).format(r.battles_30d)}
            </TableCell>
            <TableCell
              className={cn(
                "hidden text-right tabular-nums sm:table-cell",
                clanBattles(r) === 0 && "text-muted-foreground/40",
              )}
            >
              {clanBattles(r) > 0 ? (
                <Hint
                  side="left"
                  content={
                    <div className="space-y-0.5 text-left">
                      <div>
                        {tGame("player-modes.skirmish")}:{" "}
                        {num(INT).format(r.skirmish_battles ?? 0)}
                      </div>
                      <div>
                        {tGame("player-modes.advances")}:{" "}
                        {num(INT).format(r.advances_battles ?? 0)}
                      </div>
                      <div>
                        {tGame("clan-modes.clan-wars")}:{" "}
                        {num(INT).format(r.clan_wars_battles ?? 0)}
                      </div>
                    </div>
                  }
                >
                  <span>{num(INT).format(clanBattles(r))}</span>
                </Hint>
              ) : (
                "—"
              )}
            </TableCell>
            <RatingCells ratings={r} />
            <RecentRatingCells row={r} className="hidden sm:table-cell" />
            <TableCell
              className={cn(
                "hidden text-right font-semibold tabular-nums sm:table-cell",
                r.winrate != null && RATING_COLOR_CLASS[winrateColor(r.winrate)],
              )}
            >
              {r.winrate != null ? num(PCT).format(r.winrate) : "—"}
            </TableCell>
            <TableCell className="hidden truncate text-right whitespace-nowrap text-muted-foreground 2xl:table-cell">
              {r.last_battle_at ? (
                <RelativeTime date={new Date(r.last_battle_at)} />
              ) : (
                "—"
              )}
            </TableCell>
            <TableCell className="text-center">
              {/* The finder's join link, seen from the other side: the way
                  out to the player on Wargaming's own portal, quiet at the
                  end of the row. */}
              <Hint side="left" content={t("portal-tip")}>
                <a
                  href={`https://${REGION_WOT_HOST[region]}/en/community/accounts/${r.account_id}-${r.nickname}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t("portal")}
                  className="inline-flex p-1 align-middle text-muted-foreground/60 transition-colors hover:text-foreground"
                >
                  <ArrowSquareOutIcon className="size-4" weight="bold" />
                </a>
              </Hint>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
