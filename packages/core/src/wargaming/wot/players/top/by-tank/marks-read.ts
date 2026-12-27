import { eq, inArray } from "drizzle-orm";
import {
  clansByRegion,
  playersByRegion,
  RegionCapability,
  regionHas,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { traced } from "@unicum.gg/core/lib/perf-trace";
import { resolvePlayerBadges } from "@unicum.gg/core/players/badges";
import type { Region } from "@unicum.gg/wargaming";
import { readModHolderRecords, readModMarks } from "./marks-mod";
import { type MarkHolderCounts, readRankedMarkHolders } from "./marks-ranked";

export type TankMarkHolder = {
  rank: number;
  marks: number;
  account_id: number;
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  battles: number;
  avg_damage: number;
  avg_assist: number;
  winrate: number;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  /** Battles on the vehicle at the first snapshot carrying the mark: what it
   * took at most. */
  marked_by: number;
  /** Whether we saw the vehicle without the mark first. When false,
   * `marked_by` is when we started tracking it rather than when it landed. */
  mark_observed: boolean;
  /** When the mark was in our data at the latest (see `markedAtSql`): the
   * date it landed by. Null when nothing dates it. */
  marked_at: Date | null;
  /** The mark percentage, 0 to 100, as the player's own garage last reported
   * it through the mod: towards the next mark below three, the standing of
   * the third at three. Null for everyone not running it. */
  mark_percent: number | null;
  is_verified: boolean;
  is_supporter: boolean;
  twitch_login: string | null;
  tournament_wins: number;
  tournament_featured_wins: number;
  tournament_best_title: string | null;
};

export type TankMarkHolders = {
  holders: TankMarkHolder[];
  /** How many players we know to hold at least each level, listed or not. */
  counts: MarkHolderCounts;
};

const NO_COUNTS: MarkHolderCounts = { mark1: 0, mark2: 0, mark3: 0 };

/** The level whose mod users lead the list. */
const FEATURED_LEVEL = 3;

/**
 * The fastest holders on one vehicle (see `*_tank_mark_holders`), with the
 * crests and the mod's report attached.
 *
 * The three-mark holders running the mod lead, by their exact percentage:
 * three marks at 100% is the rarer feat, and only the mod can prove it. A mod
 * user whose mark has not reached the holders table yet (the garage upload
 * lands before the next snapshot write) is added from their own snapshots, so
 * running the mod always puts a three-mark holder on the page. The mod's own
 * mark count also outranks the portal's, as it does everywhere else.
 */
export async function getTankMarkHolders(
  region: Region,
  tankId: number,
): Promise<TankMarkHolders> {
  // No players served means no marks read, so nobody to list.
  if (!regionHas(region, RegionCapability.Players)) {
    return { holders: [], counts: NO_COUNTS };
  }
  const [ranked, mod] = await Promise.all([
    readRankedMarkHolders(region, tankId),
    traced("marks: mod garages", () => readModMarks(region, tankId)),
  ]);
  const stored = ranked.holders;

  type Row = (typeof stored)[number] & { percent: number | null };
  const rows: Row[] = stored.map((r) => {
    const m = mod.get(r.accountId);
    return {
      ...r,
      marks: m?.marks ?? r.marks,
      percent: m?.percent ?? null,
    };
  });

  const listed = new Set(rows.map((r) => r.accountId));
  const missing = [...mod]
    .filter(([id, m]) => m.marks === FEATURED_LEVEL && !listed.has(id))
    .map(([id]) => id);
  for (const r of await traced("marks: mod records", () =>
    readModHolderRecords(region, tankId, missing, FEATURED_LEVEL),
  )) {
    rows.push({
      ...r,
      marks: FEATURED_LEVEL,
      // A handful of rows at most, read outside the ranking, so unrated.
      wn7: null,
      wn8: null,
      wnx: null,
      percent: mod.get(r.accountId)?.percent ?? null,
    });
  }
  if (rows.length === 0) return { holders: [], counts: ranked.counts };

  // Stable: within a group the ranking's order (fewest battles first) holds.
  const featured = (r: Row) =>
    r.marks === FEATURED_LEVEL && r.percent != null;
  rows.sort(
    (a, b) =>
      b.marks - a.marks ||
      Number(featured(b)) - Number(featured(a)) ||
      (featured(a) ? b.percent! - a.percent! : 0) ||
      (listed.has(a.accountId) === listed.has(b.accountId)
        ? 0
        : listed.has(a.accountId)
          ? -1
          : 1),
  );

  const ids = rows.map((r) => r.accountId);
  const [badges, clansOf] = await Promise.all([
    traced("marks: badges", () => resolvePlayerBadges(region, ids)),
    traced("marks: clans", () => readClans(region, ids)),
  ]);

  return {
    holders: rows.map((r, i) => {
      const b = badges.get(r.accountId);
      const clan = clansOf.get(r.accountId);
      return {
        rank: i + 1,
        marks: r.marks,
        account_id: r.accountId,
        nickname: r.nickname,
        // A blanked clan answers an empty tag (see `*_clans`): no clan.
        clan_tag: clan?.tag || null,
        clan_color: clan?.tag ? clan.color : null,
        battles: r.battles,
        avg_damage: r.avgDamage,
        avg_assist: r.avgAssist,
        winrate: r.winrate,
        wn7: r.wn7,
        wn8: r.wn8,
        wnx: r.wnx,
        marked_by: r.markedBy,
        mark_observed: r.markObserved,
        marked_at: r.markedAt,
        mark_percent: r.percent,
        is_verified: b?.verified ?? false,
        is_supporter: b?.supporter ?? false,
        twitch_login: b?.twitchLogin ?? null,
        tournament_wins: b?.tournamentWins ?? 0,
        tournament_featured_wins: b?.tournamentFeaturedWins ?? 0,
        tournament_best_title: b?.tournamentBestTitle ?? null,
      };
    }),
    // Never fewer than the list shows: a mod user added above is a holder too.
    counts: {
      ...ranked.counts,
      mark3: Math.max(
        ranked.counts.mark3,
        rows.filter((r) => r.marks === FEATURED_LEVEL).length,
      ),
    },
  };
}

/**
 * Each listed player's clan, from our own rows rather than stored with the
 * ranking (see the table): a few hundred lookups by key, and fresher than the
 * night.
 */
async function readClans(
  region: Region,
  accountIds: number[],
): Promise<Map<number, { tag: string | null; color: string | null }>> {
  const players = playersByRegion[region];
  const clans = clansByRegion[region];
  const rows = await db
    .select({
      accountId: players.accountId,
      tag: clans.tag,
      color: clans.color,
    })
    .from(players)
    .innerJoin(clans, eq(clans.id, players.clanId))
    .where(inArray(players.accountId, accountIds));
  return new Map(
    rows.map((r) => [Number(r.accountId), { tag: r.tag, color: r.color }]),
  );
}
