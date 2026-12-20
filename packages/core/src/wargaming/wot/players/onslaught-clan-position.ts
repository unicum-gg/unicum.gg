import type { Region } from "@unicum.gg/wargaming";
import { foldOnslaughtClans, type OnslaughtClanRow } from "./onslaught-clans";
import { pickOnslaughtSeason } from "./onslaught-seasons";

/** One clan's place on a season's Onslaught clan board. */
export type OnslaughtClanPosition = {
  row: OnslaughtClanRow | null;
  /** The board's own place. */
  rank: number | null;
  /** Clans the board holds, the "of N". */
  ranked: number;
};

/**
 * Where one clan stands on a season's Onslaught clan board, for the row the
 * board floats at its foot. Read off the very fold the board is (a pass over a
 * few thousand standings rows, no network), so the place cannot disagree with
 * it. Matched on the clan id, since the board groups by the tag a player wore
 * and resolves it to the clan we track.
 */
export async function getOnslaughtClanPosition(
  region: Region,
  clanId: number,
  eventId?: string,
): Promise<OnslaughtClanPosition> {
  const picked = await pickOnslaughtSeason(region, eventId);
  if (!picked) return { row: null, rank: null, ranked: 0 };
  const { clans } = await foldOnslaughtClans(region, picked.season);
  const row = clans.find((c) => c.clan_id === clanId) ?? null;
  return { row, rank: row?.place ?? null, ranked: clans.length };
}
