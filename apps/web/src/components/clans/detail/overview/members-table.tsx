"use client";

import { useLocale } from "@onruntime/translations/react";
import { dateLocale } from "@/lib/date-locale";
import { useFormat } from "@/hooks/use-format";
import { format } from "date-fns";
import { PlayerName } from "@/components/entity/player-name";
import { FilterSubject } from "@/components/filter-subject";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import {
  type RangeColumn,
  useLeaderboardFilter,
} from "@/hooks/use-leaderboard-filter";
import { useMemo, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { crestsOf, type ClanMemberStats, RATING_COLOR_CLASS, prColor, winrateColor, wn7Color, wn8Color, wnxColor, wtrColor } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { clanRoleName } from "@/components/game-name";
import { useTranslation } from "@/hooks/use-translation";
import {
  compareMembers,
  INT_FORMAT,
  MemberRowSkeleton,
  PCT_FORMAT,
  RatingCell,
  SortableHead,
  SortColumn,
  SortDirection,
  type SortState,
} from "@/components/clans/detail/overview/members-table-parts";

// Module scope, so the filter hook sees one reference for the page's life.
const searchMember = (m: ClanMemberStats) => [m.name];
const NO_MEMBERS: ClanMemberStats[] = [];

export function ClanMembersTable(
  props: { loading: true } | { region: Region; members: ClanMemberStats[] },
) {
  const { locale } = useLocale();
  const { num } = useFormat();
  const { t } = useTranslation(
    "components/clans/detail/overview/members-table",
  );
  const { t: tRoles } = useTranslation("game/clan-roles");
  const [sort, setSort] = useState<SortState>({
    column: SortColumn.Role,
    direction: SortDirection.Desc,
  });

  const loading = "loading" in props;
  const members = loading ? NO_MEMBERS : props.members;

  // The table's own figures, which a range can narrow on. Memoized, as the
  // filter hook keys its result on them.
  const rangeCols = useMemo<RangeColumn<ClanMemberStats>[]>(
    () => [
      { key: "battles", label: t("battles"), value: (m) => m.overall?.battles ?? null },
      { key: "wr", label: t("wr"), value: (m) => m.overall?.winsPercentage ?? null },
      { key: "wn8", label: t("wn8"), value: (m) => m.wn8 },
      { key: "wnx", label: t("wnx"), value: (m) => m.wnx },
      { key: "wn7", label: t("wn7"), value: (m) => m.wn7 },
      { key: "pr", label: t("pr"), value: (m) => m.pr ?? null },
      { key: "wtr", label: t("wtr"), value: (m) => m.wtr ?? null },
      { key: "days", label: t("days-in-clan"), value: (m) => m.daysInClan },
    ],
    [t],
  );
  const { filtered, filters } = useLeaderboardFilter(members, {
    searchFields: searchMember,
    rangeCols,
    initialRangeCol: "battles",
    syncUrl: true,
    paramPrefix: "m",
  });
  const sorted = useMemo(
    () => [...filtered].sort((a, b) => compareMembers(a, b, sort)),
    [filtered, sort],
  );

  function toggleSort(column: SortColumn) {
    setSort((prev) => {
      if (prev?.column !== column) {
        return { column, direction: SortDirection.Desc };
      }
      if (prev.direction === SortDirection.Desc) {
        return { column, direction: SortDirection.Asc };
      }
      return null;
    });
  }

  return (
    <>
    {loading ? null : (
      <div className="border-b border-fd-border px-4 py-2.5">
        <LeaderboardFilterBar filters={filters} searchNoun={FilterSubject.Players} />
      </div>
    )}
    {!loading && sorted.length === 0 ? (
      <div className="px-4 py-12 text-center text-sm text-muted-foreground">
        {t("no-match")}
      </div>
    ) : (
    <Table className="my-0! [&_td]:min-w-0 [&_td]:py-1.5! [&_tbody_td:first-child]:pl-4! [&_tbody_td:last-child]:pr-3! [&_tr>*:first-child]:w-12 [&_thead_th:nth-child(2)>button]:pl-4! [&_thead_th:last-child>button]:pr-3!">
      <TableHeader>
        <TableRow>
          <TableHead className="px-3! py-2! text-right!">#</TableHead>
          <SortableHead
            column={SortColumn.Name}
            term="Player"
            state={sort}
            onToggle={toggleSort}
          >
            {t("player")}
          </SortableHead>
          <SortableHead
            column={SortColumn.Role}
            term="Role"
            state={sort}
            onToggle={toggleSort}
            hideOnMobile
          >
            {t("role")}
          </SortableHead>
          <SortableHead
            column={SortColumn.WN7}
            state={sort}
            onToggle={toggleSort}
            align="end"
            ratingCol="wn7"
          >
            {t("wn7")}</SortableHead>
          <SortableHead
            column={SortColumn.WN730d}
            state={sort}
            onToggle={toggleSort}
            align="end"
            wnCol="wn7-30d"
          >
            {t("period", { metric: "WN7" })}
          </SortableHead>
          <SortableHead
            column={SortColumn.WN8}
            state={sort}
            onToggle={toggleSort}
            align="end"
            ratingCol="wn8"
          >
            {t("wn8")}</SortableHead>
          <SortableHead
            column={SortColumn.WN830d}
            state={sort}
            onToggle={toggleSort}
            align="end"
            wnCol="wn8-30d"
          >
            {t("period", { metric: "WN8" })}
          </SortableHead>
          <SortableHead
            column={SortColumn.WR}
            state={sort}
            onToggle={toggleSort}
            align="end"
            headClassName="max-[480px]:hidden"
          >
            {t("wr")}</SortableHead>
          <SortableHead
            column={SortColumn.WNX}
            state={sort}
            onToggle={toggleSort}
            align="end"
            ratingCol="wnx"
          >
            {t("wnx")}</SortableHead>
          {/* Wargaming's two, before the 30-day column so a reader who picked
              one reads it beside the WNX 30 days that stand in for it. */}
          <SortableHead
            column={SortColumn.PR}
            term="PR"
            state={sort}
            onToggle={toggleSort}
            align="end"
            ratingCol="pr"
          >
            {t("pr")}</SortableHead>
          <SortableHead
            column={SortColumn.WTR}
            term="WTR"
            state={sort}
            onToggle={toggleSort}
            align="end"
            ratingCol="wtr"
          >
            {t("wtr")}</SortableHead>
          <SortableHead
            column={SortColumn.WNX30d}
            state={sort}
            onToggle={toggleSort}
            align="end"
            wnCol="wnx-30d"
          >
            {t("period", { metric: "WNX" })}
          </SortableHead>
          <SortableHead
            column={SortColumn.Battles}
            term="Battles"
            state={sort}
            onToggle={toggleSort}
            align="end"
            hideOnMobile
          >
            {t("battles")}
          </SortableHead>
          <SortableHead
            column={SortColumn.Joined}
            term="Joined"
            state={sort}
            onToggle={toggleSort}
            align="end"
            hideOnMobile
          >
            {t("joined")}
          </SortableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading
          ? Array.from({ length: 12 }, (_, i) => <MemberRowSkeleton key={i} />)
          : sorted.map((m, idx) => {
          return (
            <TableRow key={m.accountId}>
              <TableCell className="text-right tabular-nums text-muted-foreground">
                {idx + 1}
              </TableCell>
              <TableCell className="font-medium">
                {/* The clan is the page's own subject, so the tag is not
                    repeated on every one of its members. Everything else about
                    the identity, crests included, is the site's usual format:
                    this table used to pass no tournament fields, so a member
                    who had won one wore nothing here and the crest on the home
                    leaderboard. */}
                <PlayerName
                  region={props.region}
                  player={{
                    nickname: m.name,
                    accountId: m.accountId,
                    ...crestsOf(m),
                  }}
                />
              </TableCell>
              <TableCell className="hidden text-muted-foreground sm:table-cell">
                {clanRoleName(m.role, tRoles)}
              </TableCell>
              <RatingCell
                value={
                  m.wn7 ?? (m.overall && m.overall.battles === 0 ? 0 : null)
                }
                color={m.wn7 != null ? wn7Color(m.wn7) : null}
                ratingCol="wn7"
              />
              <RatingCell
                value={m.wn730d ?? (m.battles30d === 0 ? 0 : null)}
                color={m.wn730d != null ? wn7Color(m.wn730d) : null}
                wnCol="wn7-30d"
              />
              <RatingCell
                value={
                  m.wn8 ?? (m.overall && m.overall.battles === 0 ? 0 : null)
                }
                color={m.wn8 != null ? wn8Color(m.wn8) : null}
                ratingCol="wn8"
              />
              <RatingCell
                value={m.wn830d ?? (m.battles30d === 0 ? 0 : null)}
                color={m.wn830d != null ? wn8Color(m.wn830d) : null}
                wnCol="wn8-30d"
              />
              <TableCell
                className={cn(
                  "text-right tabular-nums max-[480px]:hidden",
                  m.overall &&
                    m.overall.battles > 0 &&
                    RATING_COLOR_CLASS[
                      winrateColor(m.overall.winsPercentage / 100)
                    ],
                )}
              >
                {m.overall ? `${num(PCT_FORMAT).format(m.overall.winsPercentage)}%` : "—"}
              </TableCell>
              <RatingCell
                value={
                  m.wnx ?? (m.overall && m.overall.battles === 0 ? 0 : null)
                }
                color={m.wnx != null ? wnxColor(m.wnx) : null}
                ratingCol="wnx"
              />
              <RatingCell
                value={m.pr ?? null}
                color={m.pr != null ? prColor(m.pr) : null}
                ratingCol="pr"
                integer
              />
              <RatingCell
                value={m.wtr ?? null}
                color={m.wtr != null ? wtrColor(m.wtr) : null}
                ratingCol="wtr"
                integer
              />
              <RatingCell
                value={m.wnx30d ?? (m.battles30d === 0 ? 0 : null)}
                color={m.wnx30d != null ? wnxColor(m.wnx30d) : null}
                wnCol="wnx-30d"
              />
              <TableCell className="hidden text-right tabular-nums sm:table-cell">
                {m.overall ? num(INT_FORMAT).format(m.overall.battles) : "—"}
              </TableCell>
              <TableCell className="hidden text-right text-xs text-muted-foreground tabular-nums sm:table-cell">
                {format(
                  // eslint-disable-next-line react-hooks/purity -- portal API only gives us days_in_clan, not the join timestamp, so we derive it from "now" at render time
                  new Date(Date.now() - m.daysInClan * 86_400_000),
                  "d MMM yyyy",
                  { locale: dateLocale(locale) },
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
    )}
    </>
  );
}
