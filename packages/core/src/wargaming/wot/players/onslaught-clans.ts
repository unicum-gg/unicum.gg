import { asc, eq, inArray, sql } from "drizzle-orm";
import {
  clansByRegion,
  onslaughtBoardRank,
  OnslaughtRank,
  onslaughtRatingsByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { createRegionCache } from "@unicum.gg/core/lib/region-cache";
import { type Region } from "@unicum.gg/wargaming";
import {
  describeOnslaughtSeason,
  pickOnslaughtSeason,
  type OnslaughtSeason,
  type OnslaughtSeasonRow,
  type OnslaughtSeasonRef,
} from "./onslaught-seasons";

/** One clan of the Onslaught clan board: its ranked players, folded. */
export type OnslaughtClanRow = {
  /** Place on the default order (most ranked players, then most Legends). */
  place: number;
  /** Null when the tag matches no clan we track. The row still renders, by tag. */
  clan_id: number | null;
  tag: string;
  color: string | null;
  name: string | null;
  emblem: string | null;
  /** Players of the clan on the board, Legends and Champions together. */
  ranked: number;
  legends: number;
  champions: number;
  /** Mean rating points of those players, rounded. */
  avg_rating: number;
  /** Battles they played in the mode over the season, summed. */
  battles: number;
  /** The clan's best placed player. */
  best_rank: number;
  best_account_id: number;
  best_nickname: string;
};

export type OnslaughtClanBoard = {
  season: OnslaughtSeason | null;
  seasons: OnslaughtSeasonRef[];
  clans: OnslaughtClanRow[];
  totals: {
    /** Every ranked player of the season. */
    ranked: number;
    /** Those of them who played it in a clan. */
    inClan: number;
  };
};

/**
 * The Onslaught board read by clan. Wargaming ranks players only, so this is
 * our own fold of the season's standings, grouped by the clan each player wore
 * ON THE BOARD (the tag the source recorded, rewritten every pass and frozen
 * when the season ends) rather than the clan they hold today: a clan is
 * credited with the players it fought the season with, and a past season does
 * not reshuffle because someone moved on.
 *
 * A pure read of a few thousand rows, folded in memory, plus one batched clan
 * lookup for the emblems and names.
 */
export async function getOnslaughtClanLeaderboard(
  region: Region,
  eventId?: string,
): Promise<OnslaughtClanBoard> {
  const picked = await pickOnslaughtSeason(region, eventId);
  if (!picked) {
    return { season: null, seasons: [], clans: [], totals: { ranked: 0, inClan: 0 } };
  }
  const { all, season } = picked;
  const [described, folded] = await Promise.all([
    describeOnslaughtSeason(region, all, season),
    foldOnslaughtClans(region, season),
  ]);
  return {
    season: described.season,
    seasons: described.seasons,
    clans: folded.clans,
    totals: folded.totals,
  };
}

/**
 * One season's standings folded by clan, in the board's own order. The core
 * of the clan board, and of a clan's own record, which reads it season by
 * season to find where that clan placed.
 */
export async function foldOnslaughtClans(
  region: Region,
  season: OnslaughtSeasonRow,
): Promise<{
  clans: OnslaughtClanRow[];
  totals: OnslaughtClanBoard["totals"];
}> {
  const ratings = onslaughtRatingsByRegion[region];
  const rows = await db
    .select({
      rank: ratings.rank,
      accountId: ratings.accountId,
      rating: ratings.rating,
      battles: ratings.battles,
      name: ratings.name,
      currentName: ratings.currentName,
      clanTag: ratings.clanTag,
      clanColor: ratings.clanColor,
    })
    .from(ratings)
    .where(eq(ratings.eventId, season.eventId))
    .orderBy(asc(ratings.rank));

  const thresholds = {
    elitePosition: season.elitePosition,
    masterPosition: season.masterPosition,
  };

  type Fold = Omit<OnslaughtClanRow, "place" | "clan_id" | "name" | "emblem" | "avg_rating"> & {
    ratingSum: number;
  };
  // Keyed case-insensitively, like the clan table's own `tag_lower`. Rows come
  // in rank order, so the first player seen of a clan is its best placed one.
  const byTag = new Map<string, Fold>();
  let inClan = 0;
  for (const r of rows) {
    const tag = r.clanTag?.trim();
    if (!tag) continue;
    inClan++;
    const key = tag.toLowerCase();
    let fold = byTag.get(key);
    if (!fold) {
      fold = {
        tag,
        color: r.clanColor,
        ranked: 0,
        legends: 0,
        champions: 0,
        battles: 0,
        ratingSum: 0,
        best_rank: r.rank,
        best_account_id: Number(r.accountId),
        best_nickname: r.currentName ?? r.name,
      };
      byTag.set(key, fold);
    }
    fold.ranked++;
    fold.battles += r.battles;
    fold.ratingSum += r.rating;
    const rank = onslaughtBoardRank(r.rank, thresholds);
    if (rank === OnslaughtRank.Legend) fold.legends++;
    else if (rank === OnslaughtRank.Champion) fold.champions++;
  }

  const identities = await resolveClansByTag(region, [...byTag.keys()]);

  const clans = [...byTag.entries()]
    .map(([key, f]): Omit<OnslaughtClanRow, "place"> => {
      const clan = identities.get(key);
      return {
        clan_id: clan?.id ?? null,
        tag: clan?.tag ?? f.tag,
        color: clan?.color ?? f.color,
        name: clan?.name ?? null,
        emblem: clan?.emblem ?? null,
        ranked: f.ranked,
        legends: f.legends,
        champions: f.champions,
        avg_rating: Math.round(f.ratingSum / f.ranked),
        battles: f.battles,
        best_rank: f.best_rank,
        best_account_id: f.best_account_id,
        best_nickname: f.best_nickname,
      };
    })
    // Presence first, since that is what a clan board on a player ranking can
    // honestly measure: how many of its players made it. Legends break the tie,
    // then the level of the whole group, then its best player.
    .sort(
      (a, b) =>
        b.ranked - a.ranked ||
        b.legends - a.legends ||
        b.avg_rating - a.avg_rating ||
        a.best_rank - b.best_rank,
    )
    .map((c, i) => ({ place: i + 1, ...c }));

  return { clans, totals: { ranked: rows.length, inClan } };
}

type ClanIdentityRow = {
  id: number;
  tag: string;
  color: string;
  name: string;
  emblem: string;
};

/**
 * The clan behind each tag. A tag is not an identity: Wargaming frees a
 * disbanded clan's tag and anyone may take it, so several rows can share one.
 * The live holder wins, then the one we refreshed last, which is the clan the
 * source most plausibly meant.
 */
async function resolveClansByTag(
  region: Region,
  tagsLower: string[],
): Promise<Map<string, ClanIdentityRow>> {
  if (tagsLower.length === 0) return new Map();
  const clans = clansByRegion[region];
  const rows = await db
    .select({
      id: clans.id,
      tag: clans.tag,
      tagLower: clans.tagLower,
      color: clans.color,
      name: clans.name,
      emblem: clans.emblem,
      isDisbanded: clans.isDisbanded,
      lastRefreshedAt: clans.lastRefreshedAt,
    })
    .from(clans)
    .where(inArray(clans.tagLower, tagsLower));
  const out = new Map<string, ClanIdentityRow & { live: boolean; at: number }>();
  for (const r of rows) {
    const candidate = {
      id: Number(r.id),
      tag: r.tag,
      color: r.color,
      name: r.name,
      emblem: r.emblem,
      live: !r.isDisbanded,
      at: r.lastRefreshedAt?.getTime() ?? 0,
    };
    const held = out.get(r.tagLower);
    if (
      !held ||
      (candidate.live && !held.live) ||
      (candidate.live === held.live && candidate.at > held.at)
    ) {
      out.set(r.tagLower, candidate);
    }
  }
  return out;
}

/**
 * How many seasons put a player wearing each tag on the board, by lowercased
 * tag, read whole and held for ten minutes.
 *
 * The clan page asks this of every clan it renders, to decide whether to offer
 * an Onslaught tab at all, and a clan that has never been on the board is the
 * overwhelming majority: measured over the 9.5 days to 2026-12-27 it was
 * 1,441,132 calls at 120ms, 48 core-hours of the database's 1,831, nearly all
 * of it `lower(trim())` over every row of the table to answer zero. The table
 * holds 7,523 rows on EU, so the whole fold is cheaper than one of those calls
 * and the answer is then a map lookup.
 *
 * Ten minutes against a capture that writes every five, so a clan reaching the
 * board gets its tab within two passes. Nothing here is on screen, only whether
 * a tab is: see `onslaught-watchdog` for why a settled season stops moving.
 */
const seasonsByTag = createRegionCache(async (region) => {
  const ratings = onslaughtRatingsByRegion[region];
  const rows = (await db.execute(sql`
    SELECT lower(trim(clan_tag)) AS tag, count(DISTINCT event_id)::int AS n
    FROM ${ratings}
    WHERE clan_tag IS NOT NULL AND trim(clan_tag) <> ''
    GROUP BY 1
  `)) as unknown as Array<{ tag: string; n: number }>;
  return new Map(rows.map((r) => [r.tag, Number(r.n)]));
}, 10 * 60 * 1000);

/**
 * How many seasons put a player wearing this tag on the board, which is
 * whether the clan page offers an Onslaught tab at all. It matches on the tag
 * the way the fold does, so it agrees with the clan's own record without
 * folding every season to find out.
 */
export async function countClanOnslaughtSeasons(
  region: Region,
  tag: string,
): Promise<number> {
  const seasons = await seasonsByTag.get(region);
  return seasons.get(tag.trim().toLowerCase()) ?? 0;
}
