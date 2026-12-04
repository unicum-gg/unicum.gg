"use client";

import {
  CLAN_MAX_MEMBERS,
  RECRUITMENT_ACTIVE_BATTLES_30D,
  LanguageSource,
  RATING_COLOR_CLASS,
  winrateColor,
  type RecruitmentFit,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { ClanName } from "@/components/entity/clan-name";
import { clanIdentityFromRow } from "@/components/entity/clan-identity";
import { HeadLabel } from "@/components/head-label";
import { LanguageFlags } from "@/components/language-flags";
import { FitCell } from "@/components/recruitment/fit-cell";
import {
  RatingCells,
  RatingHeads,
  RecentRatingCells,
  RecentRatingHeads,
  type RecentRatingRow,
} from "@/components/recruitment/rating-cells";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  JoinLink,
  type JoinLinkClan,
  type JoinLinkReader,
} from "@/components/clans/finder/join-link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

const INT = { maximumFractionDigits: 0 } as const;
const PCT = { style: "percent", maximumFractionDigits: 1 } as const;

/** One clan as `/clans/finder` answers it. */
export type FinderClanRow = JoinLinkClan & RecentRatingRow & {
  clan_id: number;
  tag: string;
  name: string;
  color: string;
  emblem: string | null;
  languages: string[];
  members_count: number;
  active_members: number;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  pr: number | null;
  wtr: number | null;
  winrate: number | null;
  battles_30d: number | null;
  stronghold_battles_30d: number;
  fit: RecruitmentFit | null;
};

/**
 * The clan finder's rows. Its own component because two places draw it: the
 * board, and the preview under the sign-in offer, which has to look exactly
 * like what signing in gets.
 */
export function FinderTable({
  region,
  rows,
  ranked,
  firstRank,
  loading = false,
  reader = null,
}: {
  region: Region;
  rows: FinderClanRow[];
  /** Whether the Fit column is drawn. */
  ranked: boolean;
  firstRank: number;
  loading?: boolean;
  /** The signed-in reader, whose figures the join link compares with each
   * clan's minimums. */
  reader?: JoinLinkReader | null;
}) {
  const { num } = useFormat();
  const { t } = useTranslation("components/clans/finder/board");
  // The mode's name is Wargaming's, already written down per language.
  const { t: tGame } = useTranslation("game/vocabulary");
  const medianTip = t("median-tip", {
    battles: num(INT).format(RECRUITMENT_ACTIVE_BATTLES_30D),
  });
  const recentTip = t("median-30d-tip", {
    battles: num(INT).format(RECRUITMENT_ACTIVE_BATTLES_30D),
  });
  return (
    <TooltipProvider>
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
          <TableHead>{t("clan")}</TableHead>
          <TableHead className="hidden w-24 text-center! md:table-cell">
            {t("members")}
          </TableHead>
          <TableHead className="w-20 text-right!">{t("active")}</TableHead>
          {/* Medians of the ACTIVE members, which is not what the clan page's
              averages are (battle-weighted, over the whole roster), so the
              heading says so and the tooltip says why: the same clan showing
              two different numbers under one name read as a bug. */}
          <RatingHeads
            className="w-32"
            label={(metric) => t("median-rating", { metric })}
            tip={medianTip}
          />
          <RecentRatingHeads
            className="hidden w-32 sm:table-cell"
            label={(metric) => t("rating-30d", { metric })}
            tip={recentTip}
          />
          <TableHead className="hidden w-28 text-right! sm:table-cell">
            <HeadLabel label={t("median-wr")} tip={medianTip} />
          </TableHead>
          <TableHead className="hidden w-32 text-right! lg:table-cell">
            <HeadLabel label={t("battles-30d")} tip={medianTip} />
          </TableHead>
          <TableHead className="hidden w-28 text-right! xl:table-cell">
            {t("stronghold-30d", { stronghold: tGame("features.stronghold") })}
          </TableHead>
          {ranked && <TableHead className="w-32 text-right!">{t("fit")}</TableHead>}
          <TableHead className="w-10">
            <span className="sr-only">{t("apply")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r, i) => (
          <TableRow key={r.clan_id}>
            <TableCell className="text-center text-muted-foreground tabular-nums">
              {firstRank + i}
            </TableCell>
            <TableCell>
              <ClanName
                region={region}
                clan={clanIdentityFromRow(r)}
                showEmblem
                showName
                size={14}
                trailing={
                  r.languages.length > 0 ? (
                    <span className="ml-auto hidden h-4 shrink-0 sm:inline-flex">
                      <LanguageFlags
                        languages={r.languages}
                        source={LanguageSource.Declared}
                        size="s"
                        region={region}
                        link={false}
                      />
                    </span>
                  ) : null
                }
              />
            </TableCell>
            <TableCell className="hidden text-center text-muted-foreground tabular-nums md:table-cell">
              {t("members-of", {
                count: num(INT).format(r.members_count),
                max: num(INT).format(CLAN_MAX_MEMBERS),
              })}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {num(INT).format(r.active_members)}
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
            <TableCell className="hidden text-right text-muted-foreground tabular-nums lg:table-cell">
              {r.battles_30d != null ? num(INT).format(r.battles_30d) : "—"}
            </TableCell>
            <TableCell
              className={cn(
                "hidden text-right tabular-nums xl:table-cell",
                r.stronghold_battles_30d === 0 && "text-muted-foreground/40",
              )}
            >
              {r.stronghold_battles_30d > 0
                ? num(INT).format(r.stronghold_battles_30d)
                : "—"}
            </TableCell>
            {ranked && <FitCell fit={r.fit} />}
            <TableCell className="text-center">
              <JoinLink region={region} clan={r} reader={reader} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    </TooltipProvider>
  );
}
