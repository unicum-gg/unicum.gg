import {
  CLANLESS_MAX_DAYS_WITHOUT_CLAN,
  ratingMetricFromCookie,
  type DaysWithoutClan,
  type RatingMetric,
} from "@unicum.gg/shared";
import type {
  RecentRatingFigures,
  ClanlessPlayer,
  FinderClan,
  FinderPlayer,
  Fitted,
} from "@unicum.gg/core/recruitment";
import * as S from "@/services/openapi/schemas";

/** The query the four recruitment endpoints share: rows, metric, language. */
export function readRecruitmentQuery(req: Request): {
  limit: number;
  metric: RatingMetric;
  lang: string | null;
} {
  const url = new URL(req.url);
  return {
    limit: Math.max(
      1,
      Math.min(
        S.RECRUITMENT_MAX_LIMIT,
        Number(url.searchParams.get("limit")) || S.TOP_DEFAULT_LIMIT,
      ),
    ),
    metric: ratingMetricFromCookie(url.searchParams.get("metric")),
    lang: url.searchParams.get("lang") || null,
  };
}

/** The clanless board's days-without-a-clan bounds, an invalid one ignored. */
export function readDaysWithoutClan(req: Request): DaysWithoutClan {
  const url = new URL(req.url);
  const bound = (name: string): number | null => {
    const raw = url.searchParams.get(name);
    const days = Number(raw);
    return raw !== null &&
      raw.trim() !== "" &&
      Number.isInteger(days) &&
      days >= 0 &&
      days <= CLANLESS_MAX_DAYS_WITHOUT_CLAN
      ? days
      : null;
  };
  return {
    min: bound("min_days_without_clan"),
    max: bound("max_days_without_clan"),
  };
}

/** The 30-day ratings, keyed as the wire names them. */
function recentRatingFields(r: RecentRatingFigures) {
  return { wn7_30d: r.wn7, wn8_30d: r.wn8, wnx_30d: r.wnx };
}

/** One clan as the wire carries it, on the general and the personal list. */
export function clanRow(r: Fitted<FinderClan>) {
  return {
    clan_id: r.clanId,
    tag: r.tag,
    name: r.name,
    color: r.color,
    emblem: r.emblem,
    languages: r.languages,
    members_count: r.membersCount,
    active_members: r.activeMembers,
    ...r.ratings,
    ...recentRatingFields(r.ratings30d),
    winrate: r.winrate,
    battles_30d: r.battles30d,
    stronghold_battles_30d: r.strongholdBattles30d,
    recruiting_policy: r.recruiting?.policy ?? null,
    recruiting_min_winrate: r.recruiting?.minWinrate ?? null,
    recruiting_min_battles: r.recruiting?.minBattles ?? null,
    fit: r.fit,
  };
}

/** The signed-in reader's clan, as the clanless board's `/me` names it. */
export function clanSubject(c: FinderClan) {
  const row: Partial<ReturnType<typeof clanRow>> = clanRow({ ...c, fit: null });
  delete row.fit;
  return row as Omit<ReturnType<typeof clanRow>, "fit">;
}

/** One clanless player as the wire carries it. */
export function clanlessRow(r: Fitted<ClanlessPlayer>) {
  return {
    account_id: r.accountId,
    nickname: r.nickname,
    battles: r.battles,
    battles_30d: r.battles30d,
    winrate: r.winrate,
    ...r.ratings,
    ...recentRatingFields(r.ratings30d),
    last_battle_at: r.lastBattleAt?.toISOString() ?? null,
    languages: r.languages,
    last_clan_tag: r.lastClanTag,
    last_clan_color: r.lastClanColor,
    last_clan_left_at: r.lastClanLeftAt?.toISOString() ?? null,
    skirmish_battles: r.skirmishBattles,
    advances_battles: r.advancesBattles,
    clan_wars_battles: r.clanWarsBattles,
    fit: r.fit,
  };
}

/** The signed-in player, as the clan finder's `/me` names them. */
export function playerSubject(p: FinderPlayer) {
  return {
    account_id: p.accountId,
    nickname: p.nickname,
    clan_id: p.clanId,
    battles: p.battles,
    battles_30d: p.battles30d,
    winrate: p.winrate,
    ...p.ratings,
    languages: p.languages,
  };
}
