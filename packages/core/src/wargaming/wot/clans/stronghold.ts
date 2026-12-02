import { Region, type StrongholdModeStats } from "@unicum.gg/wargaming";
import { wg } from "../../client";

export type { ClanStrongholdData } from "@unicum.gg/wargaming";

export const fetchClanStronghold = (region: Region, clanId: number) =>
  wg.region(region).stronghold.clan({ clanId });

const SKIRMISH_T11_FIELDS = [
  "skirmish_statistics.total_11",
  "skirmish_statistics.total_11_in_28d",
  "skirmish_statistics.win_11",
] as const;

/**
 * Tier XI Skirmish records, from the documented API because the `wgsh-*` host
 * that carries every other tier still answers 6, 8 and 10 only (checked
 * 2026-11-09 against clans holding hundreds of tier XI battles).
 *
 * Logs and returns what it has rather than throwing: this call is on another
 * budget than the sample it accompanies, and a clan missing from the map keeps
 * its last tier XI figures, so a failure here must not cost the other tiers.
 */
export async function fetchClanSkirmishT11(
  region: Region,
  clanIds: number[],
): Promise<Map<number, StrongholdModeStats>> {
  const records = new Map<number, StrongholdModeStats>();
  // China does not serve this endpoint, and asking anyway is not free. It
  // answers INVALID_LANGUAGE whatever is sent, which is how that realm
  // reports a method it does not carry rather than anything to do with a
  // language. Measured rather than inferred, because the error names a
  // parameter and so invites somebody to go looking for the right value:
  // all THIRTEEN languages the realm declares on `/wot/encyclopedia/info/`
  // are refused here, and that list is EU's own (cs de en es fr ko pl ru th
  // tr vi zh-cn zh-tw), as is sending no language at all. The same `en` on
  // the same realm with the same key is served by `clans/info`. The refusal
  // is a 407 and not in `RETRIABLE_WG_CODES`, so it costs one call rather
  // than the retry ladder, but one call per clan against a realm sharing the
  // demo key's budget is the clan backfill competing with itself.
  //
  // Nor is the dedicated stronghold host a way around it: `game_api`'s
  // `stronghold_info` carries tiers 6, 8 and 10 and no 11, on China and on
  // Europe alike, checked on a clan with 10,617 tier X battles so it is the
  // shape of the payload and not a quiet clan. That host is what the game
  // itself reads strongholds from, so the tier is absent from the only
  // surface a player ever sees it through. It is simply absent there, like
  // the two capabilities the realm does not declare, and the other tiers
  // come from that host as everywhere else.
  if (region === Region.CN) return records;
  try {
    const rows = await wg.region(region).api.wot.stronghold.claninfoBatch({
      clanIds,
      fields: SKIRMISH_T11_FIELDS,
    });
    for (const [clanId, row] of rows) {
      const stats = row.skirmish_statistics;
      if (stats?.total_11 == null || stats.win_11 == null) continue;
      records.set(clanId, {
        battles: stats.total_11,
        wins: stats.win_11,
        battles28d: stats.total_11_in_28d ?? 0,
      });
    }
  } catch (err) {
    console.error(`[clan-stronghold-${region}] tier XI read failed:`, err);
  }
  return records;
}
