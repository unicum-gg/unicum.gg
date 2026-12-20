import type { Region } from "@unicum.gg/wargaming";
import {
  type ManeuversClanRow,
  type ManeuversPlayerRow,
  readManeuversBoard,
} from "@/services/maneuvers/leaderboard";

/** One account's place on a Maneuvers edition's player board. */
export type ManeuversPosition = {
  row: ManeuversPlayerRow | null;
  /** Wargaming's own place, which the board prints. */
  rank: number | null;
  /** Players the edition ranks, the "of N". */
  ranked: number;
};

/**
 * Where one account stands on an edition's player board, for the row the
 * board floats at its foot. Nothing is counted: the place is the edition's
 * own, read off the very board the page reads (`readManeuversBoard`, already
 * cached server-side), so the two cannot disagree.
 */
export async function getManeuversPosition(
  region: Region,
  eventName: string | null,
  accountId: number,
): Promise<ManeuversPosition> {
  const board = await readManeuversBoard(region, eventName);
  const row = board.players.find((r) => r.accountId === accountId) ?? null;
  return {
    row,
    rank: row?.place ?? null,
    ranked: board.standing?.playerCount ?? board.players.length,
  };
}

/** One clan's place on a Maneuvers edition's clan board. */
export type ManeuversClanPosition = {
  row: ManeuversClanRow | null;
  /** The edition's own place. */
  rank: number | null;
  /** Clans the edition ranks, the "of N". */
  ranked: number;
};

/** Where one clan stands on an edition's clan board, read as the board is. */
export async function getManeuversClanPosition(
  region: Region,
  eventName: string | null,
  clanId: number,
): Promise<ManeuversClanPosition> {
  const board = await readManeuversBoard(region, eventName);
  const row = board.clans.find((r) => r.clanId === clanId) ?? null;
  return {
    row,
    rank: row?.place ?? null,
    ranked: board.standing?.clanCount ?? board.clans.length,
  };
}
