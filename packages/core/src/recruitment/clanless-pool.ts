import { lt, sql } from "drizzle-orm";
import {
  CLANLESS_MIN_BATTLES,
  CLANLESS_MIN_BATTLES_30D,
  CLANLESS_RECENT_LEFT_DAYS,
  RECRUITMENT_ACTIVE_BATTLES_30D,
  clanlessPlayersByRegion,
  playerClanHistoryByRegion,
  playerSnapshotsByRegion,
  playersByRegion,
  scoreLanguageStints,
  withSpokenLanguages,
  type ClanlessPlayersTable,
  type LanguageStint,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { readSpokenLanguages } from "@unicum.gg/core/languages/spoken";
import { recentBattlesSql } from "@unicum.gg/core/players/recent-rating";
import type { Region } from "@unicum.gg/wargaming";

const INSERT_CHUNK = 2000;

/**
 * A player's 30-day ratings off `p`, the `*_players` row. An account idle past
 * the window keeps the figure of the window it last played in, which is
 * withheld rather than shown as current. So is one resting on a handful of
 * battles (one battle read 904 against a 5,584 career): the floor is the one
 * the finder counts a clan's members from. Read by the pool and by the
 * signed-in player the finder ranks for, so the two sides of a fit agree.
 */
export const recentRatingColumns = sql.raw(
  ["wn7", "wn8", "wnx"]
    .map(
      (m) =>
        `CASE WHEN p.last_battle_at >= now() - interval '30 days' AND p.battles_30d >= ${RECRUITMENT_ACTIVE_BATTLES_30D} THEN p.${m}_30d END AS ${m}_30d`,
    )
    .join(", "),
);

type PlayerRow = {
  account_id: string | number;
  nickname: string;
  battles: number;
  battles_30d: number | null;
  winrate: number | null;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  pr: number | null;
  wtr: number | null;
  wn7_30d: number | null;
  wn8_30d: number | null;
  wnx_30d: number | null;
  last_battle_at: Date | string | null;
  last_clan_tag: string | null;
  last_clan_color: string | null;
  last_clan_left_at: Date | string | null;
  skirmish_battles: number | string | null;
  advances_battles: number | string | null;
  clan_wars_battles: number | string | null;
};

type StintRow = {
  account_id: string | number;
  languages: string[] | null;
  duration_ms: number | string | null;
};

/**
 * Rebuild the region's clanless pool: every account with no clan that clears
 * `CLANLESS_MIN_BATTLES` career and `CLANLESS_MIN_BATTLES_30D` recent battles,
 * or that left a clan in the last `CLANLESS_RECENT_LEFT_DAYS` and played in
 * that window. The second half reads the clan history, so it is asked only of
 * the accounts that played recently (3s on EU warm, against 78s unbounded).
 *
 * "No clan" is `*_players.clan_id`, which `account/info` rewrites on every
 * snapshot, so it is as fresh as the player's last battle we saw, which for an
 * account playing two battles a day is today.
 *
 * The clan-mode battles come off each account's latest snapshot (2.5s for the
 * EU pool once warm, 30s the first time cold), which is what lets a recruiter
 * see whether a player ever took part in a clan's battles.
 *
 * The language is the one piece the player row lacks, and it is inferred from
 * the stored clan history with `scoreLanguageStints`, the function the player
 * page, the leaderboards and the marks board all end at, so a player is the
 * same language here as everywhere else. The stints are read in SQL rather than
 * by deserializing each document, for the reason `recomputeMarksLanguages`
 * gives: a hundred thousand history documents carry far more clan metadata than
 * the two-letter codes this needs.
 */
export async function recomputeClanlessPlayers(region: Region): Promise<number> {
  const players = playersByRegion[region];
  const history = playerClanHistoryByRegion[region];
  const snapshots = playerSnapshotsByRegion[region];
  const table = clanlessPlayersByRegion[region];

  const pool = sql`
    SELECT p.account_id, p.id
    FROM ${players} p
    WHERE p.clan_id IS NULL
      AND p.soft_deleted_at IS NULL
      AND p.battles >= ${CLANLESS_MIN_BATTLES}
      AND (
        (
          p.battles_30d >= ${CLANLESS_MIN_BATTLES_30D}
          AND p.last_battle_at >= now() - interval '30 days'
        )
        OR (
          p.last_battle_at > now() - make_interval(days => ${CLANLESS_RECENT_LEFT_DAYS})
          AND EXISTS (
            SELECT 1
            FROM ${history} rh,
              LATERAL jsonb_array_elements(rh.data->'pastStints') rs
            WHERE rh.account_id = p.account_id
              AND rs->>'leftAt' IS NOT NULL
              AND (rs->>'leftAt')::timestamptz
                > now() - make_interval(days => ${CLANLESS_RECENT_LEFT_DAYS})
          )
        )
      )
  `;

  // The last clan left is the past stint with the latest `leftAt`, picked in
  // the same statement so the row lands whole.
  const rows = (await db.execute(sql`
    WITH pool AS (${pool})
    SELECT
      p.account_id, p.nickname, p.battles, ${recentBattlesSql("p")} AS battles_30d, p.winrate,
      p.wn7, p.wn8, p.wnx, p.pr, p.wtr, p.last_battle_at,
      ${recentRatingColumns},
      last.tag AS last_clan_tag,
      last.color AS last_clan_color,
      last.left_at AS last_clan_left_at,
      modes.skirmish_battles,
      modes.advances_battles,
      modes.clan_wars_battles
    FROM pool
    INNER JOIN ${players} p ON p.account_id = pool.account_id
    LEFT JOIN ${history} h ON h.account_id = pool.account_id
    LEFT JOIN LATERAL (
      SELECT s->'clan'->>'tag' AS tag, s->'clan'->>'color' AS color,
        (s->>'leftAt')::timestamptz AS left_at
      FROM jsonb_array_elements(COALESCE(h.data->'pastStints', '[]'::jsonb)) s
      WHERE s->>'leftAt' IS NOT NULL
      ORDER BY (s->>'leftAt')::timestamptz DESC
      LIMIT 1
    ) last ON true
    LEFT JOIN LATERAL (
      SELECT
        COALESCE(sn.skirmish_battles, 0) AS skirmish_battles,
        COALESCE(sn.fortified_battles, 0) AS advances_battles,
        COALESCE(sn.cw_absolute_battles, 0) + COALESCE(sn.cw_champion_battles, 0)
          + COALESCE(sn.cw_middle_battles, 0) AS clan_wars_battles
      FROM ${snapshots} sn
      WHERE sn.player_id = pool.id
      ORDER BY sn.taken_at DESC
      LIMIT 1
    ) modes ON true
  `)) as unknown as PlayerRow[];

  const stints = (await db.execute(sql`
    WITH pool AS (${pool})
    SELECT h.account_id,
      s->'clan'->'languages' AS languages,
      EXTRACT(EPOCH FROM
        ((s->>'leftAt')::timestamptz - (s->>'joinedAt')::timestamptz)
      ) * 1000 AS duration_ms
    FROM ${history} h
    INNER JOIN pool ON pool.account_id = h.account_id,
      LATERAL jsonb_array_elements(h.data->'pastStints') s
    WHERE s->>'leftAt' IS NOT NULL
  `)) as unknown as StintRow[];

  const byAccount = new Map<number, LanguageStint[]>();
  for (const row of stints) {
    if (!row.languages || row.languages.length === 0) continue;
    const durationMs = Number(row.duration_ms);
    if (!Number.isFinite(durationMs) || durationMs <= 0) continue;
    const accountId = Number(row.account_id);
    const list = byAccount.get(accountId) ?? [];
    list.push({ languages: row.languages, durationMs });
    byAccount.set(accountId, list);
  }

  const spoken = await readSpokenLanguages(region);
  const computedAt = new Date();
  const toDate = (v: Date | string | null) => (v == null ? null : new Date(v));
  const values: ClanlessPlayersTable["$inferInsert"][] = rows.map((r) => {
    const accountId = Number(r.account_id);
    const history = byAccount.get(accountId);
    return {
      accountId,
      nickname: r.nickname,
      battles: r.battles,
      battles30d: r.battles_30d,
      winrate: r.winrate,
      wn7: r.wn7,
      wn8: r.wn8,
      wnx: r.wnx,
      pr: r.pr,
      wtr: r.wtr,
      wn730d: r.wn7_30d,
      wn830d: r.wn8_30d,
      wnx30d: r.wnx_30d,
      lastBattleAt: toDate(r.last_battle_at),
      languages: withSpokenLanguages(
        history ? scoreLanguageStints(history) : [],
        spoken.get(accountId),
      ),
      lastClanTag: r.last_clan_tag,
      lastClanColor: r.last_clan_color,
      lastClanLeftAt: toDate(r.last_clan_left_at),
      skirmishBattles: Number(r.skirmish_battles ?? 0),
      advancesBattles: Number(r.advances_battles ?? 0),
      clanWarsBattles: Number(r.clan_wars_battles ?? 0),
      computedAt,
    };
  });

  // Upserted and then swept, rather than emptied and refilled, for the reason
  // `clans/top/ratings` documents: `DELETE` everything plus `INSERT` everything
  // inside one transaction can reuse no space, since the deleted rows are not
  // vacuumable while the transaction that deleted them is open. Measured on EU,
  // 2026-12-28: 161,863 live rows against 806,972 dead ones, 83% of the table.
  // `computed_at`, which the rows above already carry, is what lets the players
  // who have since joined a clan be swept without naming every key.
  await db.transaction(async (tx) => {
    for (let i = 0; i < values.length; i += INSERT_CHUNK) {
      await tx
        .insert(table)
        .values(values.slice(i, i + INSERT_CHUNK))
        .onConflictDoUpdate({
          target: table.accountId,
          set: {
            nickname: sql`EXCLUDED.nickname`,
            battles: sql`EXCLUDED.battles`,
            battles30d: sql`EXCLUDED.battles_30d`,
            winrate: sql`EXCLUDED.winrate`,
            wn7: sql`EXCLUDED.wn7`,
            wn8: sql`EXCLUDED.wn8`,
            wnx: sql`EXCLUDED.wnx`,
            pr: sql`EXCLUDED.pr`,
            wtr: sql`EXCLUDED.wtr`,
            wn730d: sql`EXCLUDED.wn7_30d`,
            wn830d: sql`EXCLUDED.wn8_30d`,
            wnx30d: sql`EXCLUDED.wnx_30d`,
            lastBattleAt: sql`EXCLUDED.last_battle_at`,
            languages: sql`EXCLUDED.languages`,
            lastClanTag: sql`EXCLUDED.last_clan_tag`,
            lastClanColor: sql`EXCLUDED.last_clan_color`,
            lastClanLeftAt: sql`EXCLUDED.last_clan_left_at`,
            skirmishBattles: sql`EXCLUDED.skirmish_battles`,
            advancesBattles: sql`EXCLUDED.advances_battles`,
            clanWarsBattles: sql`EXCLUDED.clan_wars_battles`,
            computedAt: sql`EXCLUDED.computed_at`,
          },
        });
    }
    await tx.delete(table).where(lt(table.computedAt, computedAt));
  });
  return values.length;
}
