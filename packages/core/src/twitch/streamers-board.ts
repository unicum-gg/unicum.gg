import { sql } from "drizzle-orm";
import { clansByRegion, playersByRegion, RatingMetric, streamers } from "@unicum.gg/shared";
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
      ${streamers.followers} AS followers
    FROM ${streamers}
    INNER JOIN ${players} p ON p.account_id = ${streamers.accountId}
    LEFT JOIN ${clans} c ON c.id = p.clan_id
    WHERE ${streamers.region} = ${region}
      AND p.soft_deleted_at IS NULL
  `)) as unknown as RawStreamersBoardRow[];
  return rows.map(toStreamersBoardRow);
}
