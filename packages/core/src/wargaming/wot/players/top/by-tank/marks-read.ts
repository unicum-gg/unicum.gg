import { asc, eq, inArray } from "drizzle-orm";
import {
  clansByRegion,
  playersByRegion,
  RegionCapability,
  regionHas,
  topMarksByTankByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { resolvePlayerBadges } from "@unicum.gg/core/players/badges";
import type { Region } from "@unicum.gg/wargaming";
import { recentColumn } from "@unicum.gg/core/players/recent-rating";
import { readModHolderRecords, readModMarks } from "./marks-mod";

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
  /** The account's ratings over its last 30 days, every vehicle together.
   * Null past 30 days idle. */
  wn7_30d: number | null;
  wn8_30d: number | null;
  wnx_30d: number | null;
  /** Battles on the vehicle at the first snapshot carrying the mark: what it
   * took at most. */
  marked_by: number;
  /** Whether we saw the vehicle without the mark first. When false,
   * `marked_by` is when we started tracking it rather than when it landed. */
  mark_observed: boolean;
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
  computedAt: Date | null;
};

/** The level whose mod users lead the list. */
const FEATURED_LEVEL = 3;

/**
 * The fastest holders on one vehicle, from the nightly ranking (see
 * `*_top_marks_by_tank`), with the crests and the mod's report attached.
 *
 * The three-mark holders running the mod lead, by their exact percentage:
 * three marks at 100% is the rarer feat, and only the mod can prove it. They
 * are ranked here rather than in the night's list because the percentage moves
 * with every battle, and a mod user the night left out (too slow, or under its
 * hundred-battle floor) is added from their own snapshots, so running the mod
 * always puts a three-mark holder on the page. The mod's own mark count also
 * outranks the portal's, as it does everywhere else.
 */
export async function getTankMarkHolders(
  region: Region,
  tankId: number,
): Promise<TankMarkHolders> {
  // No players served means no nightly walk, so no relation to read.
  if (!regionHas(region, RegionCapability.Players)) {
    return { holders: [], computedAt: null };
  }
  const table = topMarksByTankByRegion[region];
  const [stored, mod] = await Promise.all([
    db
      .select({
        accountId: table.accountId,
        nickname: table.nickname,
        marks: table.marks,
        rank: table.rank,
        battles: table.battles,
        avgDamage: table.avgDamage,
        avgAssist: table.avgAssist,
        winrate: table.winrate,
        wn7: table.wn7,
        wn8: table.wn8,
        wnx: table.wnx,
        markedBy: table.markedBy,
        markObserved: table.markObserved,
        computedAt: table.computedAt,
      })
      .from(table)
      .where(eq(table.tankId, tankId))
      .orderBy(asc(table.rank)),
    readModMarks(region, tankId),
  ]);

  type Row = Omit<(typeof stored)[number], "computedAt" | "rank"> & {
    percent: number | null;
  };
  const rows: Row[] = stored.map(({ computedAt: _, rank: __, ...r }) => {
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
  for (const r of await readModHolderRecords(
    region,
    tankId,
    missing,
    FEATURED_LEVEL,
  )) {
    rows.push({
      ...r,
      marks: FEATURED_LEVEL,
      // Ratings are computed by the walk; one read here would need the whole
      // expected-value context for a handful of rows, so the cells stay empty.
      wn7: null,
      wn8: null,
      wnx: null,
      percent: mod.get(r.accountId)?.percent ?? null,
    });
  }
  if (rows.length === 0) return { holders: [], computedAt: null };

  // Stable: within a group the night's order (fewest battles first) holds.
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
  const [badges, extrasOf] = await Promise.all([
    resolvePlayerBadges(region, ids),
    readPlayerExtras(region, ids),
  ]);

  return {
    holders: rows.map((r, i) => {
      const b = badges.get(r.accountId);
      const extras = extrasOf.get(r.accountId);
      return {
        rank: i + 1,
        marks: r.marks,
        account_id: r.accountId,
        nickname: r.nickname,
        // A blanked clan answers an empty tag (see `*_clans`): no clan.
        clan_tag: extras?.tag || null,
        clan_color: extras?.tag ? extras.color : null,
        battles: r.battles,
        avg_damage: r.avgDamage,
        avg_assist: r.avgAssist,
        winrate: r.winrate,
        wn7: r.wn7,
        wn8: r.wn8,
        wnx: r.wnx,
        wn7_30d: extras?.wn730d ?? null,
        wn8_30d: extras?.wn830d ?? null,
        wnx_30d: extras?.wnx30d ?? null,
        marked_by: r.markedBy,
        mark_observed: r.markObserved,
        mark_percent: r.percent,
        is_verified: b?.verified ?? false,
        is_supporter: b?.supporter ?? false,
        twitch_login: b?.twitchLogin ?? null,
        tournament_wins: b?.tournamentWins ?? 0,
        tournament_featured_wins: b?.tournamentFeaturedWins ?? 0,
        tournament_best_title: b?.tournamentBestTitle ?? null,
      };
    }),
    computedAt: stored[0]?.computedAt ?? null,
  };
}

/**
 * What the listed players carry on their own row: the clan, joined from our
 * rows rather than stored with the ranking (see the table), and the account's
 * 30-day ratings, which a recruiter reading a mark list wants beside it. Both
 * fresher than the night, for a few hundred lookups by key.
 */
async function readPlayerExtras(
  region: Region,
  accountIds: number[],
): Promise<Map<number, PlayerExtras>> {
  const players = playersByRegion[region];
  const clans = clansByRegion[region];
  const rows = await db
    .select({
      accountId: players.accountId,
      tag: clans.tag,
      color: clans.color,
      // Withheld past 30 days idle, as everywhere a 30-day figure is shown.
      wn730d: recentColumn(players.lastBattleAt, players.wn730d),
      wn830d: recentColumn(players.lastBattleAt, players.wn830d),
      wnx30d: recentColumn(players.lastBattleAt, players.wnx30d),
    })
    .from(players)
    .leftJoin(clans, eq(clans.id, players.clanId))
    .where(inArray(players.accountId, accountIds));
  return new Map(rows.map((r) => [Number(r.accountId), r]));
}

type PlayerExtras = {
  tag: string | null;
  color: string | null;
  wn730d: number | null;
  wn830d: number | null;
  wnx30d: number | null;
};
