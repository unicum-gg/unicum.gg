import { and, asc, eq, sql } from "drizzle-orm";
import { onslaughtRatingsByRegion } from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { type Region } from "@unicum.gg/wargaming";
import { foldOnslaughtClans, type OnslaughtClanRow } from "./onslaught-clans";
import {
  describeOnslaughtSeason,
  pickOnslaughtSeason,
  type OnslaughtSeason,
  type OnslaughtSeasonRef,
} from "./onslaught-seasons";

/** Where the clan placed on one season's clan board. */
export type ClanOnslaughtSeason = {
  eventId: string;
  codename: string | null;
  seasonOrdinal: string | null;
  endDate: string | null;
  /** Clans with a ranked player that season, the field the place is out of. */
  clans: number;
} & Pick<
  OnslaughtClanRow,
  | "place"
  | "ranked"
  | "legends"
  | "champions"
  | "avg_rating"
  | "battles"
  | "best_rank"
  | "best_nickname"
>;

/** One of the clan's players on the season's board. */
export type ClanOnslaughtMember = {
  rank: number;
  accountId: number;
  /** Current nickname, falling back to the one the board recorded. */
  nickname: string;
  rating: number;
  battles: number;
};

export type ClanOnslaught = {
  season: OnslaughtSeason | null;
  seasons: OnslaughtSeasonRef[];
  /** Every season the clan placed in, newest first. */
  history: ClanOnslaughtSeason[];
  /** Its players on the selected season's board, in rank order. */
  members: ClanOnslaughtMember[];
};

/**
 * A clan's Onslaught record: where it placed on each season's clan board, and
 * which of its players hold a place on the selected one (the newest unless
 * `eventId` names another).
 *
 * Read through the same fold as the clan board, so the clan page and the board
 * cannot disagree on a place. A clan is matched by id, never by tag alone: the
 * fold already resolved each tag to the clan most plausibly behind it, and an
 * archived clan whose tag has been retaken must not inherit the new holder's
 * season.
 */
export async function getClanOnslaught(
  region: Region,
  clanId: number,
  eventId?: string,
): Promise<ClanOnslaught> {
  const picked = await pickOnslaughtSeason(region, eventId);
  if (!picked) {
    return { season: null, seasons: [], history: [], members: [] };
  }
  const { all, season } = picked;

  // Every season is folded, since the history needs each one's place. A
  // season is a few thousand rows, and there are three a year.
  const [described, ...folds] = await Promise.all([
    describeOnslaughtSeason(region, all, season),
    ...all.map((s) => foldOnslaughtClans(region, s)),
  ]);

  const history: ClanOnslaughtSeason[] = [];
  let standing: OnslaughtClanRow | null = null;
  all.forEach((s, i) => {
    const clans = folds[i].clans;
    const row = clans.find((c) => c.clan_id === clanId);
    if (!row) return;
    if (s.eventId === season.eventId) standing = row;
    history.push({
      eventId: s.eventId,
      codename: s.codename,
      seasonOrdinal: s.seasonOrdinal,
      endDate: s.endDate?.toISOString() ?? null,
      clans: clans.length,
      place: row.place,
      ranked: row.ranked,
      legends: row.legends,
      champions: row.champions,
      avg_rating: row.avg_rating,
      battles: row.battles,
      best_rank: row.best_rank,
      best_nickname: row.best_nickname,
    });
  });

  const members = standing
    ? await readMembers(region, season.eventId, (standing as OnslaughtClanRow).tag)
    : [];


  return {
    season: described.season,
    seasons: described.seasons,
    history,
    members,
  };
}

async function readMembers(
  region: Region,
  eventId: string,
  tag: string,
): Promise<ClanOnslaughtMember[]> {
  const ratings = onslaughtRatingsByRegion[region];
  const rows = await db
    .select({
      rank: ratings.rank,
      accountId: ratings.accountId,
      name: ratings.name,
      currentName: ratings.currentName,
      rating: ratings.rating,
      battles: ratings.battles,
    })
    .from(ratings)
    .where(
      and(
        eq(ratings.eventId, eventId),
        // The tag the board recorded, matched like the fold matches it.
        sql`lower(trim(${ratings.clanTag})) = ${tag.trim().toLowerCase()}`,
      ),
    )
    .orderBy(asc(ratings.rank));
  return rows.map((r) => ({
    rank: r.rank,
    accountId: Number(r.accountId),
    nickname: r.currentName ?? r.name,
    rating: r.rating,
    battles: r.battles,
  }));
}
