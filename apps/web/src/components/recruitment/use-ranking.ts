"use client";

import useSWR from "swr";
import type { DaysWithoutClan, RatingMetric } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { RecruitmentGap } from "@/components/recruitment/prompt";
import { useHydrated } from "@/hooks/use-hydrated";
import { useSession } from "@/lib/auth-client";
import { unicum } from "@/services/sdk";

/** The whole list, paginated client-side: the API's own ceiling. */
export const RECRUITMENT_LIMIT = 500;

type Side = "finder" | "clanless";

const NO_BOUNDS: DaysWithoutClan = { min: null, max: null };

/** The bounds as the clanless endpoints spell them, absent ones left out. */
function daysQuery({ min, max }: DaysWithoutClan) {
  return {
    ...(min !== null ? { min_days_without_clan: min } : {}),
    ...(max !== null ? { max_days_without_clan: max } : {}),
  };
}

/** The general list or the reader's own, plus why it is not their own. */
export type Ranking<Row, Subject> = {
  /** Rows to show, or null for "the page's own prerendered rows". */
  rows: Row[] | null;
  total: number | null;
  /** Who the rows are ranked for, when they are. */
  subject: Subject | null;
  gap: RecruitmentGap | null;
  accountRegion: string | null;
  loading: boolean;
};

/** `/me` from either page, in one shape: who it is ranked for, and the rows. */
type MeData = {
  signed_in: boolean;
  account_region: string | null;
  subject: unknown;
  results: unknown[];
  total: number;
};

async function fetchMe(
  side: Side,
  region: Region,
  metric: RatingMetric,
  lang: string | null,
  days: DaysWithoutClan,
): Promise<MeData> {
  const query = { metric, limit: RECRUITMENT_LIMIT, ...(lang ? { lang } : {}) };
  if (side === "finder") {
    const d = await unicum.region(region).clans.finderMe(query);
    return { ...d, subject: d.player };
  }
  const d = await unicum.region(region).players.clanlessMe({
    ...query,
    ...daysQuery(days),
  });
  return { ...d, subject: d.clan };
}

async function fetchGeneral(
  side: Side,
  region: Region,
  metric: RatingMetric,
  lang: string | null,
  days: DaysWithoutClan,
): Promise<{ results: unknown[]; total: number }> {
  const query = { metric, limit: RECRUITMENT_LIMIT, ...(lang ? { lang } : {}) };
  return side === "finder"
    ? unicum.region(region).clans.finder(query)
    : unicum.region(region).players.clanless({
        ...query,
        ...daysQuery(days),
      });
}

/**
 * Which list a recruitment page shows the reader.
 *
 * Signed in, it is their own, read from `/me`, where the server takes the
 * subject from the session: there is no parameter to rank for anybody else,
 * since a personal ranking is what logging in is for. Signed out (or on another
 * server, or with no clan on the clanless board) it is the general list the page
 * was prerendered with, re-fetched only when the reader's rating pick is not the
 * one it was ordered on, or when the clanless board bounds how long its players
 * have been without a clan (`daysWithoutClan`), which the server applies before
 * it keeps the first rows.
 */
export function useRecruitmentRanking<Row, Subject>(
  side: Side,
  region: Region,
  metric: RatingMetric,
  initialMetric: RatingMetric,
  language: string | null,
  daysWithoutClan: DaysWithoutClan = NO_BOUNDS,
): Ranking<Row, Subject> {
  const hydrated = useHydrated();
  const bounded = daysWithoutClan.min !== null || daysWithoutClan.max !== null;
  const { data: session, isPending } = useSession();
  const signedIn = hydrated && !isPending && Boolean(session?.user);
  const settled = hydrated && !isPending;

  const me = useSWR(
    signedIn
      ? ([`${side}-me`, region, metric, language, daysWithoutClan.min, daysWithoutClan.max] as const)
      : null,
    ([, r, m, l, min, max]) => fetchMe(side, r, m, l, { min, max }),
    { keepPreviousData: true, shouldRetryOnError: false },
  );
  // Ranked as soon as there is somebody to rank for, even if the language
  // filter leaves no row: an empty personal list is still the reader's own.
  const subject = me.data?.subject ?? null;
  const ranked = subject ? me.data : null;

  // The general list, needed whenever the personal one is not there and the
  // page's own rows are on another metric or not narrowed the same way.
  const needGeneral =
    settled &&
    !ranked &&
    !(signedIn && me.isLoading) &&
    (metric !== initialMetric || bounded);
  const general = useSWR(
    needGeneral
      ? ([`${side}-general`, region, metric, language, daysWithoutClan.min, daysWithoutClan.max] as const)
      : null,
    ([, r, m, l, min, max]) => fetchGeneral(side, r, m, l, { min, max }),
    { keepPreviousData: true },
  );

  let gap: RecruitmentGap | null = null;
  if (settled && !signedIn) gap = RecruitmentGap.SignedOut;
  else if (me.data && !ranked) {
    if (me.data.account_region && me.data.account_region !== region) {
      gap = RecruitmentGap.OtherRegion;
    } else if (side === "clanless" && me.data.signed_in) {
      // Signed in on this server with nothing to rank for: no clan, or a clan
      // with no active member, which reads the same to the reader.
      gap = RecruitmentGap.NoClan;
    } else {
      gap = RecruitmentGap.Untracked;
    }
  }

  const source = ranked ?? (needGeneral ? general.data : null);
  return {
    rows: source ? (source.results as unknown as Row[]) : null,
    total: source ? source.total : null,
    subject: subject as unknown as Subject | null,
    gap,
    accountRegion: me.data?.account_region ?? null,
    loading: (signedIn && me.isLoading) || (needGeneral && general.isLoading),
  };
}
