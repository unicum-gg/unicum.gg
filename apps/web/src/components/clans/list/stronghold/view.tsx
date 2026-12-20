"use client";

import { useOwnRowInView } from "@/components/own-row/in-view";
import { jumpToOwnRow } from "@/components/own-row/jump";
import {
  StrongholdOwnRow,
  useStrongholdPosition,
} from "@/components/clans/list/stronghold/own-row";
import { Interpolate } from "@/components/interpolate";
import { BoardUpdated } from "@/components/board-updated";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import { LeaderboardFilterBar } from "@/components/players/list/filter-bar";
import { StrongholdRatingScale } from "@/components/clans/list/stronghold/rating-scale";
import {
  type RankedStrongholdEntry,
  StrongholdTable,
} from "@/components/clans/list/stronghold/table";
import { StrongholdTierTabs } from "@/components/clans/list/stronghold/tier-tabs";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelSeparator,
  PanelTitle,
} from "@/components/panel";
import { PeriodInlineSelect } from "@/components/period-inline-select";
import {
  type RangeColumn,
  useLeaderboardFilter,
} from "@/hooks/use-leaderboard-filter";
import { StrongholdPeriod, StrongholdSort, StrongholdTier, STRONGHOLD_MIN_BATTLES, TIER_SORT_OPTIONS } from "@unicum.gg/shared";
import type { StrongholdLeaderboardEntry } from "@/services/clans/stronghold-leaderboard";
import { unicum } from "@/services/sdk";
import { isStrongholdPeriod, useStrongholdPeriod } from "@/hooks/use-period";
import { type Region, REGION_EMOJI, REGION_LABEL } from "@unicum.gg/wargaming";
import { FilterSubject } from "@/components/filter-subject";
import { RatingScaleTitle } from "@/components/home/rating-scale";
import { useTranslation } from "@/hooks/use-translation";

// The board's own menu order, which is the enum's: shortest window first,
// Overall last. Deliberately not the stats tables' `STATS_PERIODS`, whose
// order is their column order and puts Overall first.
const BOARD_PERIODS = Object.values(StrongholdPeriod);

export function StrongholdLeaderboardView({
  region,
  tier,
  initialResults,
  computedAt,
}: {
  region: Region;
  tier: StrongholdTier;
  initialResults: StrongholdLeaderboardEntry[];
  /** When the prerendered board was computed; every window shares the pass. */
  computedAt: string | null;
}) {
  const { t } = useTranslation("components/clans/list/stronghold/view");
  const { t: tGame } = useTranslation("game/vocabulary");
  const { t: tCol } = useTranslation("components/columns");
  // Sort is per-tier local state (not shared); period IS the shared
  // `unicum.period` cookie (same one the home leaderboards use), so picking it
  // here carries back to them and vice versa. Read through the stronghold-aware
  // hook, not `usePeriod`: these boards rank on four windows and that one knows
  // only the two the home panels share, so it would clamp 24h/7d to Overall.
  const [sort, setSortState] = useState<StrongholdSort>(StrongholdSort.Rating);
  const [period, setPeriodCookie] = useStrongholdPeriod();

  // The page is prerendered (ISR) at the canonical view (SR + Overall), seeded
  // here as `initialResults`. Sort/period are then swapped client-side by
  // re-fetching that variant's top 100 through the SDK, no route navigation, so
  // switching stays a single cheap hit onto the materialized endpoint. The
  // cookie hydrating to `30d` after mount flips the key and refetches on its own.
  const { data } = useSWR(
    ["stronghold-top", region, tier, sort, period] as const,
    ([, r, t, s, p]) =>
      unicum
        .region(r)
        .clans.strongholdTop({ tier: t, sort: s, period: p })
        .then((res) => res.results as unknown as StrongholdLeaderboardEntry[]),
    {
      fallbackData: initialResults,
      revalidateOnMount: false,
      keepPreviousData: true,
    },
  );
  const results = data ?? initialResults;

  // Rank the server ordering once, before any narrowing, so the # column keeps
  // each clan's true standing when the filter bar hides the rows above it.
  const ranked = useMemo<RankedStrongholdEntry[]>(
    () => results.map((entry, i) => ({ ...entry, rank: i + 1 })),
    [results],
  );
  const searchFields = useCallback(
    (r: RankedStrongholdEntry) => [r.tag, r.name],
    [],
  );
  const rangeCols = useMemo<RangeColumn<RankedStrongholdEntry>[]>(
    () => [
      { key: "sr", label: tCol("sr"), value: (r) => r.sr },
      { key: "srb", label: tCol("srb"), value: (r) => r.srb },
      ...(TIER_SORT_OPTIONS[tier].includes(StrongholdSort.Elo)
        ? [{ key: "elo", label: tCol("elo"), value: (r: RankedStrongholdEntry) => r.elo }]
        : []),
      { key: "battles", label: tCol("battles"), value: (r) => r.battles },
      {
        key: "winrate",
        label: tCol("winrate"),
        value: (r) => (r.battles > 0 ? (r.wins / r.battles) * 100 : null),
      },
      { key: "members", label: tCol("members"), value: (r) => r.membersCount },
    ],
    [tCol, tier],
  );
  // The board is a single table (unlike the three metric boards on /clans), so
  // the filter can own `?q=&rc=&min=&max=` without fighting a sibling over them.
  const { filtered, filters } = useLeaderboardFilter(ranked, {
    searchFields,
    rangeCols,
    initialRangeCol: "sr",
    syncUrl: true,
  });

  // The reader's clan, on the board on screen. The board is one page of a
  // hundred, so a place within it only needs the filter dropped to be shown.
  const position = useStrongholdPosition(region, tier, sort, period);
  const own = position?.clan?.clanId ?? null;
  const onScreen = own != null && filtered.some((r) => r.clanId === own);
  // Shown until the reader's row is on screen, not merely on the page: a row
  // further down the page is still one the reader cannot see.
  const ownInView = useOwnRowInView(onScreen, `${sort}:${period}:${filtered.length}`);
  const ownRank = position?.rank ?? null;
  const jump =
    ownRank != null && ownRank <= results.length
      ? () => jumpToOwnRow(() => {}, filters.clear)
      : undefined;

  // Reflect sort/period in the URL without a Next navigation (a plain
  // `history.replaceState`, so no RSC round-trip), keeping the Overall/SR URL
  // clean. This preserves shareable deep links, which the mount effect re-reads.
  function syncUrl(nextSort: StrongholdSort, nextPeriod: StrongholdPeriod) {
    // Read the live params rather than starting empty: the filter bar writes its
    // own keys there, and a fresh set would drop them on the next sort click.
    const params = new URLSearchParams(window.location.search);
    if (nextSort !== StrongholdSort.Rating) params.set("sort", nextSort);
    else params.delete("sort");
    if (nextPeriod !== StrongholdPeriod.Overall)
      params.set("period", nextPeriod);
    else params.delete("period");
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      // The hash is kept, as the shared param store keeps it: it can be
      // carrying something else entirely, such as `#settings/billing`.
      `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`,
    );
  }

  function setSort(s: StrongholdSort) {
    setSortState(s);
    syncUrl(s, period);
  }

  function setPeriod(p: StrongholdPeriod) {
    setPeriodCookie(p);
    syncUrl(sort, p);
  }

  // Adopt a `?sort=`/`?period=` deep link once on mount (window.location is only
  // client-side; a shared `?period=` also becomes the saved preference).
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    const sp = new URLSearchParams(window.location.search);
    const rawSort = sp.get("sort");
    const nextSort = TIER_SORT_OPTIONS[tier].find((s) => s === rawSort);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deep link is only readable client-side after mount (the page is static)
    if (nextSort) setSortState(nextSort);
    const rawPeriod = sp.get("period");
    if (rawPeriod && isStrongholdPeriod(rawPeriod)) setPeriodCookie(rawPeriod);
  }, [tier, setPeriodCookie]);

  return (
    <div className="mx-auto w-full max-w-7xl">
      <Panel>
        <PanelContent className="relative px-4 py-12 text-center">
          <p className="mb-2 text-sm text-muted-foreground">
            {REGION_EMOJI[region]} {REGION_LABEL[region]}
          </p>
          <h1 className="font-heading text-4xl font-bold tracking-tight md:text-5xl">
            <Interpolate
              template={t("heading", {
                tier: tGame(`stronghold-tiers.${tier}`),
              })}
              wrap={{
                accent: (text) => <span className="text-brand">{text}</span>,
              }}
            />
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            {/* One sentence with holes rather than five fragments joined: the
                format, the window and the floor all sit somewhere else in half
                the languages we publish, and concatenating them fixed the
                English order. */}
            {t(
              period === StrongholdPeriod.Overall ? "blurb" : "blurb-period",
              {
                region: REGION_LABEL[region],
                sort: tGame(`stronghold-sorts.${sort}`),
                format:
                  tier === StrongholdTier.Advances
                    ? t("format-advances")
                    : t("format-skirmish", {
                        tier: tGame(`stronghold-tiers.${tier}`),
                      }),
                period: tGame(`stronghold-periods.${period}`),
                battles: STRONGHOLD_MIN_BATTLES[tier][period],
              },
            )}
          </p>
          <BoardUpdated at={computedAt} />
        </PanelContent>
      </Panel>

      <PanelSeparator />

      <StrongholdTierTabs region={region} activeTier={tier} />

      <PanelSeparator />

      <Panel>
        <PanelHeader>
          <PanelTitle>
            {t("panel-title", {
              count: results.length,
              tier: tGame(`stronghold-tiers.${tier}`),
            })}{" "}
            <PeriodInlineSelect
              period={period}
              periods={BOARD_PERIODS}
              label={(p) => tGame(`stronghold-periods.${p}`)}
              onChange={setPeriod}
            />
          </PanelTitle>
        </PanelHeader>
        <PanelContent className="p-0">
          {results.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              {t("no-data-yet-check-back")}</p>
          ) : (
            <>
              <div className="border-b border-fd-border px-4 py-2.5">
                <LeaderboardFilterBar filters={filters} searchNoun={FilterSubject.Clans} />
              </div>
              <StrongholdTable
                region={region}
                tier={tier}
                sort={sort}
                onSort={setSort}
                rows={filtered}
                highlight={own}
              />
              {position && !ownInView && (
                <StrongholdOwnRow
                  region={region}
                  tier={tier}
                  sort={sort}
                  position={position}
                  onJump={jump}
                />
              )}
            </>
          )}
        </PanelContent>
      </Panel>

      <PanelSeparator />

      <Panel>
        <PanelHeader>
          <PanelTitle>
            <RatingScaleTitle />
          </PanelTitle>
        </PanelHeader>
        <PanelContent className="p-0">
          <StrongholdRatingScale />
        </PanelContent>
      </Panel>
    </div>
  );
}
