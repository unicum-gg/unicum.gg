import { sql } from "drizzle-orm";
import {
  clansByRegion,
  playersByRegion,
  RatingMetric,
  STREAMER_STATS_DAYS,
  streamerLiveSamples,
  streamers,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { recentBattlesSql, recentRatingSql } from "@unicum.gg/core/players/recent-rating";
import type { Region } from "@unicum.gg/wargaming";
import {
  type RawStreamersBoardRow,
  type StreamersBoardRow,
  toStreamersBoardRow,
} from "./streamers-board-rows";

export type { StreamersBoardRow } from "./streamers-board-rows";

/**
 * Every streamer linked to an account of the region, with that account's
 * figures and the channel's followers: the streamers board.
 *
 * Whole, unranked and unlimited, because the population is a couple of
 * hundred rows at most (171 on EU when this shipped) and every column is a
 * reader's sort: ordering it here would only decide which order the browser
 * re-sorts. One row per account, so a streamer playing two accounts on the
 * region appears twice, each with its own figures and the channel's followers.
 * An account we hold no player row for is left out, since it has nothing to
 * show.
 *
 * The viewer columns aggregate `streamer_live_samples` over the last
 * `STREAMER_STATS_DAYS` in the same statement, so the board stays one read.
 */
export async function getStreamersBoard(region: Region): Promise<StreamersBoardRow[]> {
  const players = playersByRegion[region];
  const clans = clansByRegion[region];
  const rows = (await db.execute(sql`
    SELECT
      p.account_id, p.nickname, p.battles, p.wn7, p.wn8, p.wnx, p.pr, p.wtr,
      ${recentRatingSql(RatingMetric.Wn7)} AS wn7_30d,
      ${recentRatingSql(RatingMetric.Wn8)} AS wn8_30d,
      ${recentRatingSql(RatingMetric.Wnx)} AS wnx_30d,
      ${recentBattlesSql()} AS battles_30d,
      p.last_battle_at,
      c.tag AS clan_tag, c.color AS clan_color,
      ${streamers.twitchLogin} AS twitch_login,
      ${streamers.verified} AS twitch_verified,
      ${streamers.followers} AS followers,
      v.samples AS samples_7d, v.avg_viewers AS avg_viewers_7d, v.peak AS peak_viewers_7d
    FROM ${streamers}
    INNER JOIN ${players} p ON p.account_id = ${streamers.accountId}
    LEFT JOIN ${clans} c ON c.id = p.clan_id
    LEFT JOIN (
      SELECT ${streamerLiveSamples.twitchUserId} AS twitch_user_id,
        COUNT(*)::int AS samples,
        AVG(${streamerLiveSamples.viewers}) AS avg_viewers,
        MAX(${streamerLiveSamples.viewers})::int AS peak
      FROM ${streamerLiveSamples}
      WHERE ${streamerLiveSamples.sampledAt} > now() - make_interval(days => ${STREAMER_STATS_DAYS})
      GROUP BY 1
    ) v ON v.twitch_user_id = ${streamers.twitchUserId}
    WHERE ${streamers.region} = ${region}
      AND p.soft_deleted_at IS NULL
  `)) as unknown as RawStreamersBoardRow[];
  return rows.map(toStreamersBoardRow);
}

/**
 * When viewer sampling began, so the board can say its seven-day columns
 * cover less than that while the history is younger than the window.
 */
export async function getStreamerSamplingSince(): Promise<Date | null> {
  const [row] = (await db.execute(sql`
    SELECT MIN(${streamerLiveSamples.sampledAt}) AS since FROM ${streamerLiveSamples}
  `)) as unknown as Array<{ since: Date | string | null }>;
  return row?.since ? new Date(row.since) : null;
}

/**
 * One account's place among the region's streamers by followers, counted per
 * CHANNEL (a streamer on two accounts is one channel), ties sharing a place.
 * Null when the account streams no channel we track. One statement.
 */
export async function getStreamerFollowerRank(
  region: Region,
  accountId: number,
): Promise<{ rank: number | null; ranked: number; followers: number | null } | null> {
  const [row] = (await db.execute(sql`
    WITH mine AS (
      SELECT MAX(${streamers.followers}) AS followers
      FROM ${streamers}
      WHERE ${streamers.region} = ${region} AND ${streamers.accountId} = ${accountId}
      HAVING COUNT(*) > 0
    ),
    channels AS (
      SELECT ${streamers.twitchLogin} AS login, MAX(${streamers.followers}) AS followers
      FROM ${streamers}
      WHERE ${streamers.region} = ${region} AND ${streamers.followers} IS NOT NULL
      GROUP BY 1
    )
    SELECT mine.followers,
      (SELECT COUNT(*)::int FROM channels) AS ranked,
      (SELECT COUNT(*)::int FROM channels WHERE channels.followers > mine.followers) AS ahead
    FROM mine
  `)) as unknown as Array<{ followers: number | null; ranked: number; ahead: number | null }>;
  if (!row) return null;
  return {
    followers: row.followers,
    ranked: row.ranked,
    rank: row.followers == null ? null : (row.ahead ?? 0) + 1,
  };
}
