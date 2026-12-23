import { sql } from "drizzle-orm";
import {
  clansByRegion,
  playersByRegion,
  RatingMetric,
  RegionCapability,
  regionHas,
  tankMarkHoldersByRegion,
  tankSnapshotsByRegion,
  tankStatsByRegion,
  topPlayersByTankByRegion,
  type WnRatingMetric,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { resolvePlayerBadges } from "@unicum.gg/core/players/badges";
import { markedAtSql } from "@unicum.gg/core/players/mark-landing";
import { cachedInRedis } from "@unicum.gg/core/redis";
import { ratingContext, ratingsOf } from "@unicum.gg/core/tanks/loadout-sql";
import type { Region } from "@unicum.gg/wargaming";
import { getTankMarkHolders, type TankMarkHolder } from "./marks-read";

/** A player needs this many battles on a vehicle to be ranked on it (the
 * nightly walk's own floor). */
export const TANK_BOARD_MIN_BATTLES = 100;

/** How long the holders list is shared between readers of one vehicle. */
const LIST_TTL_SECONDS = 600;

/** How many players the nightly walk keeps per vehicle and metric. */
export const TANK_BOARD_SIZE = 30;

/** One account's career on one vehicle, read live from its newest snapshot. */
export type OwnTankRecord = {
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
  marks: number | null;
};

type RecordRow = {
  account_id: string | number;
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  battles: number | null;
  wins: number | null;
  damage_dealt: string | number | null;
  spotted: number | null;
  frags: number | null;
  dropped_capture_points: number | null;
  radio_assisted_damage: string | number | null;
  track_assisted_damage: string | number | null;
  marks_on_gun: number | null;
};

/**
 * The account's record on the vehicle, as the boards draw a row: its newest
 * snapshot by primary key, rated with the site's own formulas. Null when the
 * account is not one we track; a record with no battles when it has never
 * driven the vehicle (the caller says so rather than drawing zeroes).
 */
export async function readOwnTankRecord(
  region: Region,
  tankId: number,
  accountId: number,
): Promise<OwnTankRecord | null> {
  const players = playersByRegion[region];
  const clans = clansByRegion[region];
  const snapshots = tankSnapshotsByRegion[region];
  const [rows, context] = await Promise.all([
    db.execute(sql`
      SELECT p.account_id, p.nickname,
             NULLIF(c.tag, '') AS clan_tag, c.color AS clan_color,
             s.battles, s.wins, s.damage_dealt, s.spotted, s.frags,
             s.dropped_capture_points, s.radio_assisted_damage,
             s.track_assisted_damage, s.marks_on_gun
      FROM ${players} p
      LEFT JOIN ${clans} c ON c.id = p.clan_id
      LEFT JOIN LATERAL (
        SELECT * FROM ${snapshots}
        WHERE player_id = p.id AND tank_id = ${tankId}
        ORDER BY battles DESC LIMIT 1
      ) s ON true
      WHERE p.account_id = ${accountId} AND p.soft_deleted_at IS NULL
      LIMIT 1
    `) as unknown as Promise<RecordRow[]>,
    ratingContext(region, tankId),
  ]);
  const r = rows[0];
  if (!r) return null;
  const battles = Number(r.battles ?? 0);
  const damage = Number(r.damage_dealt ?? 0);
  const assisted =
    Number(r.radio_assisted_damage ?? 0) + Number(r.track_assisted_damage ?? 0);
  const ratings = ratingsOf(context, {
    battles,
    wins: Number(r.wins ?? 0),
    damage,
    assisted,
    kills: Number(r.frags ?? 0),
    spotted: Number(r.spotted ?? 0),
    defended: Number(r.dropped_capture_points ?? 0),
  });
  const per = (value: number) => (battles > 0 ? value / battles : 0);
  return {
    account_id: Number(r.account_id),
    nickname: r.nickname,
    clan_tag: r.clan_tag,
    clan_color: r.clan_tag ? r.clan_color : null,
    battles,
    avg_damage: per(damage),
    avg_assist: per(assisted),
    winrate: per(Number(r.wins ?? 0)) * 100,
    wn7: finite(ratings[RatingMetric.Wn7]),
    wn8: finite(ratings[RatingMetric.Wn8]),
    wnx: finite(ratings[RatingMetric.Wnx]),
    marks: r.marks_on_gun == null ? null : Number(r.marks_on_gun),
  };
}

/** Where one account stands on a vehicle's top players board. */
export type TankBoardPosition = {
  record: OwnTankRecord | null;
  /** The place on each metric's board, null where the account is not in its
   * top `TANK_BOARD_SIZE`. Read from the night's walk, like the board. */
  ranks: Record<WnRatingMetric, number | null>;
  /** Players the walk ranked on the vehicle, all of them over the floor. */
  ranked: number;
};

/**
 * The reader's line under a vehicle's top players: their own record, live, and
 * their place on each metric's board when they are on it. The board keeps the
 * top thirty only, so a place further down is not known and is not guessed.
 */
export async function getTankBoardPosition(
  region: Region,
  tankId: number,
  accountId: number,
): Promise<TankBoardPosition> {
  const none = { wn7: null, wn8: null, wnx: null };
  if (!regionHas(region, RegionCapability.Players)) {
    return { record: null, ranks: none, ranked: 0 };
  }
  const top = topPlayersByTankByRegion[region];
  const stats = tankStatsByRegion[region];
  const [record, placed, counted] = await Promise.all([
    readOwnTankRecord(region, tankId, accountId),
    db.execute(sql`
      SELECT metric, rank FROM ${top}
      WHERE tank_id = ${tankId} AND account_id = ${accountId}
    `) as unknown as Promise<Array<{ metric: string; rank: number }>>,
    db.execute(sql`
      SELECT players FROM ${stats} WHERE tank_id = ${tankId} LIMIT 1
    `) as unknown as Promise<Array<{ players: number }>>,
  ]);
  const ranks: Record<WnRatingMetric, number | null> = { ...none };
  for (const p of placed) {
    if (p.metric === "wn7" || p.metric === "wn8" || p.metric === "wnx") {
      ranks[p.metric] = Number(p.rank);
    }
  }
  return { record, ranks, ranked: Number(counted[0]?.players ?? 0) };
}

/** Where one account stands among a vehicle's mark holders. */
export type TankMarkPosition = {
  /** Their row as the list draws it: the list's own when they are in it,
   * built the same way when they are past it. Null with no mark read. */
  holder: TankMarkHolder | null;
  /** Their record on the vehicle when they hold no mark on it, so the row can
   * say how far they have got. */
  record: OwnTankRecord | null;
  rank: number | null;
  /** Whether that place is one of the listed rows, so the page holds it. */
  listed: boolean;
  /** Every holder we know of on the vehicle. */
  ranked: number;
};

/**
 * The reader's place among a vehicle's mark holders. Inside the listed 500 it
 * is the list's own place; past it, the holders strictly ahead on the list's
 * own order (more marks, then fewer battles to the mark) plus one, so ties
 * share a place.
 */
export async function getTankMarkPosition(
  region: Region,
  tankId: number,
  accountId: number,
): Promise<TankMarkPosition> {
  const empty = { holder: null, record: null, rank: null, listed: false, ranked: 0 };
  if (!regionHas(region, RegionCapability.Players)) return empty;
  const holdersTable = tankMarkHoldersByRegion[region];
  const [list, mine, total] = await Promise.all([
    // The list is a live read of every holder (4.3 s on the most marked
    // vehicle, measured), so readers of one vehicle share it for as long as
    // the list endpoint itself is cached.
    cachedInRedis(`tanks:mark-holders:${region}:${tankId}`, LIST_TTL_SECONDS, () =>
      getTankMarkHolders(region, tankId),
    ),
    db.execute(sql`
      SELECT h.marks, h.marked_by, h.mark_observed,
             ${markedAtSql(region, sql`p.id`, tankId, sql`h.marked_by`, sql`h.recorded_at`)}
               AS marked_at
      FROM ${holdersTable} h
      LEFT JOIN ${playersByRegion[region]} p ON p.account_id = h.account_id
      WHERE h.tank_id = ${tankId} AND h.account_id = ${accountId}
      ORDER BY h.marks DESC LIMIT 1
    `) as unknown as Promise<
      Array<{
        marks: number;
        marked_by: number;
        mark_observed: boolean;
        marked_at: Date | string | null;
      }>
    >,
    db.execute(sql`
      SELECT count(DISTINCT account_id)::int AS n FROM ${holdersTable}
      WHERE tank_id = ${tankId}
    `) as unknown as Promise<Array<{ n: number }>>,
  ]);
  const ranked = Math.max(Number(total[0]?.n ?? 0), list.holders.length);
  const listedRow = list.holders.find((h) => h.account_id === accountId);
  if (listedRow) {
    return { holder: listedRow, record: null, rank: listedRow.rank, listed: true, ranked };
  }
  const held = mine[0];
  const [record, ahead, badges] = await Promise.all([
    readOwnTankRecord(region, tankId, accountId),
    held
      ? (db.execute(sql`
          WITH best AS (
            SELECT DISTINCT ON (account_id) account_id, marks, marked_by
            FROM ${holdersTable}
            WHERE tank_id = ${tankId}
            ORDER BY account_id, marks DESC
          )
          SELECT count(*)::int AS n FROM best
          WHERE marks > ${held.marks}
             OR (marks = ${held.marks} AND marked_by < ${held.marked_by})
        `) as unknown as Promise<Array<{ n: number }>>)
      : Promise.resolve([]),
    resolvePlayerBadges(region, [accountId]),
  ]);
  if (!held || !record) return { ...empty, record, ranked };
  const rank = Number(ahead[0]?.n ?? 0) + 1;
  const b = badges.get(accountId);
  return {
    holder: {
      rank,
      marks: Number(held.marks),
      account_id: record.account_id,
      nickname: record.nickname,
      clan_tag: record.clan_tag,
      clan_color: record.clan_color,
      battles: record.battles,
      avg_damage: record.avg_damage,
      avg_assist: record.avg_assist,
      winrate: record.winrate,
      wn7: record.wn7,
      wn8: record.wn8,
      wnx: record.wnx,
      marked_by: Number(held.marked_by),
      mark_observed: held.mark_observed === true,
      marked_at: held.marked_at == null ? null : new Date(held.marked_at),
      mark_percent: null,
      is_verified: b?.verified ?? false,
      is_supporter: b?.supporter ?? false,
      twitch_login: b?.twitchLogin ?? null,
      tournament_wins: b?.tournamentWins ?? 0,
      tournament_featured_wins: b?.tournamentFeaturedWins ?? 0,
      tournament_best_title: b?.tournamentBestTitle ?? null,
    },
    record: null,
    rank,
    listed: false,
    ranked,
  };
}

function finite(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) ? value : null;
}
