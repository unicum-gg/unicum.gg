import type { Region } from "@unicum.gg/wargaming";
import { getTanksBoardPosition } from "@unicum.gg/core/players/tanks-board-position";
import { getStreamerFollowerRank } from "@unicum.gg/core/twitch/streamers-board";
import { type PlayerBoardRanks, toPlayerBoardRanks } from "./board-ranks-shape";

export type { PlayerBoardRanks } from "./board-ranks-shape";

/**
 * Where one player stands on the boards their profile links to: the tanks
 * board by its default ranking, and the region's streamers by followers.
 * The tanks counts are the position endpoint's own, cached ten minutes.
 */
export async function getPlayerBoardRanks(
  region: Region,
  accountId: number,
): Promise<PlayerBoardRanks> {
  const [tanks, streamer] = await Promise.all([
    getTanksBoardPosition(region, accountId, {}),
    getStreamerFollowerRank(region, accountId),
  ]);
  return toPlayerBoardRanks(
    { rank: tanks.rank, ranked: tanks.ranked, tanks: tanks.row?.tanks ?? null },
    streamer,
  );
}
