"use client";

import type React from "react";
import useSWR from "swr";
import { LogIn } from "lucide-react";
import Link from "@/components/link";
import { LoginButton } from "@/components/login-button";
import {
  TOP_PLAYERS_TABLE_CLASS,
  TopPlayerRow,
} from "@/components/players/list/top-players-list";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { numberFormat } from "@/lib/format";
import { cn } from "@/lib/utils";
import { unicum } from "@/services/sdk";
import type { TopPlayerByLanguageResult } from "@/services/wargaming/wot/players/top/by-language";
import { toRoman } from "roman-numerals";
import {
  StrongholdPeriod,
  type RatingMetric,
  type TierFloor,
} from "@unicum.gg/shared";
import { isRegion, REGION_LABEL, type Region } from "@unicum.gg/wargaming";

/** Past this a place no longer fits the rank column at the board's own size. */
const FULL_RANK_MAX = 999;
/** Past this it is printed compactly, the exact figure sitting beside the name. */
const FULL_RANK_MAX_EXACT = 9999;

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
 * Keyed on everything that picks the board (metric, window, tier floor), since
 * each one ranks the reader somewhere else.
 */
export function useMyPosition(
  region: Region,
  metric: RatingMetric,
  period: StrongholdPeriod,
  tier: TierFloor,
  enabled = true,
) {
  const { data } = useSWR(
    enabled ? (["players-top-me", region, metric, period, tier] as const) : null,
    async ([, r, m, p, floor]): Promise<MyPosition> => {
      const res = await unicum.region(r).players.topMe({
        metric: m,
        period: p,
        min_tier: String(floor) as "6" | "8" | "10",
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
 * The row floating at the foot of the board: the reader's own, with the same
 * columns as every row above it, so they can read where they stand without
 * paging to it (and from anywhere: the board stops at a thousand, the place does
 * not). Sticky to the bottom of the viewport while the board scrolls past, and
 * resting under the last row once it has.
 *
 * A second table rather than a row of the first, because the board sits in a
 * horizontally scrolling box and a sticky element sticks to its nearest
 * scrolling ancestor: inside, it would stick to a box that never scrolls
 * vertically, which is to say not at all. The same `TOP_PLAYERS_TABLE_CLASS` and
 * a `colgroup` with the header's widths keep its columns under the board's.
 *
 * Signed out it offers the login instead, which is what it is for; signed in on
 * another server it points at that server's board, where the reader is ranked.
 */
export function MyPositionRow({
  region,
  metric,
  locale,
  recent,
  period,
  tier,
  position,
}: {
  region: Region;
  metric: RatingMetric;
  locale: string;
  /** Whether the board prints its 30-day column, which this row must match. */
  recent: boolean;
  period: StrongholdPeriod;
  tier: TierFloor;
  position: MyPosition;
}) {
  const { t } = useTranslation("components/players/list/my-position");
  const format = numberFormat(locale);
  const columns = recent ? 6 : 5;

  let row: React.ReactNode;
  if (!position.signedIn) {
    row = (
      <TableRow className="hover:bg-transparent">
        <TableCell colSpan={columns} className="py-2.5!">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <span className="text-sm text-fd-foreground">{t("signed-out")}</span>
            <LoginButton callbackURL={ROUTES.PLAYERS(region)}>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 bg-brand px-2.5 py-1 text-sm font-medium text-white hover:bg-brand-strong"
              >
                <LogIn className="size-3.5" />
                {t("sign-in")}
              </button>
            </LoginButton>
          </div>
        </TableCell>
      </TableRow>
    );
  } else if (position.accountRegion && position.accountRegion !== region) {
    const home = isRegion(position.accountRegion) ? position.accountRegion : null;
    row = (
      <TableRow className="hover:bg-transparent">
        <TableCell colSpan={columns} className="py-2.5! text-sm text-muted-foreground">
          {t("other-region", {
            region: home ? REGION_LABEL[home] : position.accountRegion.toUpperCase(),
          })}{" "}
          {home && (
            <Link
              href={ROUTES.PLAYERS(home)}
              className="font-medium text-fd-foreground underline underline-offset-2"
            >
              {t("see-there")}
            </Link>
          )}
        </TableCell>
      </TableRow>
    );
  } else if (!position.player) {
    // A recent window keeps no row for an account under its floor, so that is
    // all there is to say; on the lifetime board no row means we never read it.
    const windowed = period !== StrongholdPeriod.Overall;
    row = (
      <TableRow className="hover:bg-transparent">
        <TableCell colSpan={columns} className="py-2.5! text-sm text-muted-foreground">
          {windowed
            ? t("unranked-window", {
                min: format.format(position.minBattles),
                tier: toRoman(tier),
              })
            : t("untracked")}
        </TableCell>
      </TableRow>
    );
  } else {
    const { player, rank, ranked, minBattles } = position;
    const share = rank != null && ranked > 0 ? rank / ranked : null;
    const label =
      rank == null
        ? t("unranked", {
            battles: format.format(player.battles),
            min: format.format(minBattles),
          })
        : t("ranked", {
            rank: format.format(rank),
            ranked: format.format(ranked),
            share: numberFormat(locale, {
              style: "percent",
              maximumFractionDigits: share != null && share < 0.01 ? 2 : 1,
            }).format(share ?? 0),
          });
    row = (
      <TopPlayerRow
        region={region}
        row={player}
        rank={rank}
        metric={metric}
        locale={locale}
        recent={recent}
        highlight
        rankLabel={
          rank != null && rank > FULL_RANK_MAX ? (
            // The column is sized for three digits, which is all the board
            // itself ever prints: a deeper place is allowed into the cell's
            // left padding rather than over the name, and past five digits it
            // is printed compactly (the exact one is beside the name).
            <span title={format.format(rank)} className="-ml-3 block whitespace-nowrap text-xs">
              {rank > FULL_RANK_MAX_EXACT
                ? numberFormat(locale, { notation: "compact", maximumFractionDigits: 0 }).format(rank)
                : format.format(rank)}
            </span>
          ) : undefined
        }
        nameTrailing={
          <span className="ml-auto hidden shrink-0 truncate text-xs font-medium text-brand-strong md:inline">
            {label}
          </span>
        }
      />
    );
  }

  return (
    <div
      className={cn(
        // Opaque first, then the brand tint over it: the board scrolls under
        // this row, and a translucent tint alone would let it show through.
        "sticky bottom-0 z-10 -mt-px border-t border-brand/35 bg-fd-background",
        // A shade under the row so the board reads as passing beneath it.
        "shadow-[0_-8px_16px_-8px_rgb(0_0_0/0.45)]",
      )}
    >
      <div className="bg-brand/12">
        <Table className={TOP_PLAYERS_TABLE_CLASS}>
          <colgroup>
            <col className="w-12" />
            <col />
            <col className="w-24" />
            <col className="hidden w-24 sm:table-column" />
            <col className="w-24" />
            {recent && <col className="hidden w-24 sm:table-column" />}
          </colgroup>
          <TableBody>{row}</TableBody>
        </Table>
      </div>
    </div>
  );
}
