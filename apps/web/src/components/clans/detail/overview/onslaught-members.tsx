"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import type { ClanOnslaughtData } from "@/components/clans/detail/overview/onslaught";
import { PlayerName } from "@/components/entity/player-name";
import { FilterSubject } from "@/components/filter-subject";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelSeparator,
  PanelTitle,
} from "@/components/panel";
import { TablePager, usePagination } from "@/components/table-pager";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Chip, ChipRow } from "@/components/ui/chip";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import {
  type RangeColumn,
  useLeaderboardFilter,
} from "@/hooks/use-leaderboard-filter";
import { useTranslation } from "@/hooks/use-translation";
import { styles } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  crestsOf,
  type OnslaughtBoardRank,
  onslaughtBoardRank,
  OnslaughtRank,
  onslaughtRankIcon,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

type Member = ClanOnslaughtData["members"][number];

const INT_FORMAT = { maximumFractionDigits: 0 } as const;
const PAGE_SIZE = 25;
const TIERS = [OnslaughtRank.Legend, OnslaughtRank.Champion] as const;

// Module scope, so the filter hook sees one reference for the page's life.
const searchMember = (m: Member) => [m.nickname];

/** The clan's players on the season's board, as the board ranks them. */
export function ClanOnslaughtMembers({
  region,
  members,
  elitePosition,
  masterPosition,
  seasonOrdinal,
  assetsRef,
}: {
  region: Region;
  members: Member[];
  elitePosition: number | null;
  masterPosition: number | null;
  seasonOrdinal: string | null;
  assetsRef: string | null;
}) {
  const { t } = useTranslation("components/clans/detail/overview/onslaught");
  const { t: tGame } = useTranslation("game/vocabulary");
  const { num } = useFormat();
  const fmt = num(INT_FORMAT);
  const thresholds = useMemo(
    () => ({ elitePosition, masterPosition }),
    [elitePosition, masterPosition],
  );

  // The table's own figures, which a range can narrow on. Memoized, as the
  // filter hook keys its result on them.
  const rangeCols = useMemo<RangeColumn<Member>[]>(
    () => [
      { key: "rank", label: t("rank"), value: (m) => m.rank },
      { key: "rating", label: t("rating"), value: (m) => m.rating },
      { key: "battles", label: t("battles"), value: (m) => m.battles },
    ],
    [t],
  );
  const { filtered, filters } = useLeaderboardFilter(members, {
    searchFields: searchMember,
    rangeCols,
    initialRangeCol: "rating",
    syncUrl: true,
  });

  // The board's two ranks as chips, counted over the clan's players, like the
  // player board's own. None selected means both.
  const [tiers, setTiers] = useState<Set<OnslaughtBoardRank>>(new Set());
  const counts = useMemo(() => {
    const out = { [OnslaughtRank.Legend]: 0, [OnslaughtRank.Champion]: 0 };
    for (const m of members) {
      const rank = onslaughtBoardRank(m.rank, thresholds);
      if (rank) out[rank]++;
    }
    return out;
  }, [members, thresholds]);
  const shown = useMemo(
    () =>
      tiers.size === 0
        ? filtered
        : filtered.filter((m) => {
            const rank = onslaughtBoardRank(m.rank, thresholds);
            return rank != null && tiers.has(rank);
          }),
    [filtered, tiers, thresholds],
  );
  const toggleTier = (rank: OnslaughtBoardRank) =>
    setTiers((prev) => {
      const next = new Set(prev);
      if (next.has(rank)) next.delete(rank);
      else next.add(rank);
      return next;
    });

  // Memoized above, so its identity only moves when a filter does, which is
  // what the pager resets on.
  const { paged, pager } = usePagination(shown, PAGE_SIZE, { param: "members" });

  const tierChips = (
    <ChipRow>
      {TIERS.map((rank) => (
        <Chip key={rank} active={tiers.has(rank)} onClick={() => toggleTier(rank)}>
          <span className="inline-flex items-center gap-1.5">
            <Image
              src={onslaughtRankIcon(rank, seasonOrdinal, assetsRef, 40)}
              alt=""
              width={16}
              height={16}
              className="h-4 w-4"
            />
            {tGame(`onslaught-tiers.${rank}`)}
            <span className="tabular-nums text-fd-muted-foreground/70">
              ({fmt.format(counts[rank])})
            </span>
          </span>
        </Chip>
      ))}
    </ChipRow>
  );

  return (
    <>
      <PanelSeparator />
      <Panel>
        <PanelHeader>
          <PanelTitle>
            {t("members", { count: fmt.format(members.length) })}
          </PanelTitle>
        </PanelHeader>
        <PanelContent className="p-0">
          <div className="border-b border-fd-border px-4 py-2.5">
            <LeaderboardFilterBar
              filters={filters}
              searchNoun={FilterSubject.Players}
              extra={tierChips}
            />
          </div>
          {shown.length === 0 ? (
            <div className="px-4 py-12 text-center text-sm text-muted-foreground">
              {t("no-match")}
            </div>
          ) : (
          <Table
            className={cn(
              "my-0! table-fixed",
              "[&_td]:min-w-0 [&_td]:py-2!",
              "[&_tbody_td:first-child]:pl-4! [&_tbody_td:last-child]:pr-4!",
              "[&_thead_th:first-child]:pl-4! [&_thead_th:last-child]:pr-4!",
            )}
          >
            <TableHeader>
              <TableRow>
                <TableHead className="w-20 text-center!">{t("rank")}</TableHead>
                <TableHead>{t("player")}</TableHead>
                <TableHead className={cn(styles.hiddenColumn, "w-36")}>
                  {t("tier")}
                </TableHead>
                <TableHead className="w-32 text-right!">{t("rating")}</TableHead>
                <TableHead className={cn(styles.hiddenColumn, "w-24 text-right!")}>
                  {t("battles")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paged.map((m) => {
                const rank = onslaughtBoardRank(m.rank, thresholds);
                return (
                  <TableRow key={m.accountId}>
                    <TableCell className="text-center tabular-nums text-muted-foreground">
                      {fmt.format(m.rank)}
                    </TableCell>
                    <TableCell>
                      <PlayerName
                        region={region}
                        href={ROUTES.PLAYER_ONSLAUGHT(region, m.nickname)}
                        player={{
                          nickname: m.nickname,
                          accountId: m.accountId,
                          ...crestsOf(m),
                        }}
                      />
                    </TableCell>
                    <TableCell className={styles.hiddenColumn}>
                      {rank ? (
                        <span className="inline-flex items-center gap-1.5 text-sm">
                          <Image
                            src={onslaughtRankIcon(rank, seasonOrdinal, assetsRef, 40)}
                            alt=""
                            width={16}
                            height={16}
                            className="h-4 w-4"
                          />
                          {tGame(`onslaught-tiers.${rank}`)}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {fmt.format(m.rating)}
                    </TableCell>
                    <TableCell className={cn(styles.hiddenColumn, "text-right tabular-nums")}>
                      {fmt.format(m.battles)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          )}
          {pager.total > PAGE_SIZE ? <TablePager pager={pager} /> : null}
        </PanelContent>
      </Panel>
    </>
  );
}
