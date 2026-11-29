"use client";

import Image from "next/image";
import type { ClanOnslaughtData } from "@/components/clans/detail/overview/onslaught";
import { PlayerName } from "@/components/entity/player-name";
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
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { styles } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  crestsOf,
  onslaughtBoardRank,
  onslaughtRankIcon,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

type Member = ClanOnslaughtData["members"][number];

const INT_FORMAT = { maximumFractionDigits: 0 } as const;
const PAGE_SIZE = 25;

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
  // `members` is the SWR answer as it arrived, so its identity only moves when
  // the data does, which is what the pager resets on.
  const { paged, pager } = usePagination(members, PAGE_SIZE, { param: "members" });
  const thresholds = { elitePosition, masterPosition };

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
          {pager.total > PAGE_SIZE ? <TablePager pager={pager} /> : null}
        </PanelContent>
      </Panel>
    </>
  );
}
