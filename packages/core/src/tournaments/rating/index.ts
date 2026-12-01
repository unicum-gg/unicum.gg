import { eq, inArray } from "drizzle-orm";
import {
  CompetitiveFormat,
  playersByRegion,
  tournamentClanRatingsByRegion,
  tournamentPlayerRatingsByRegion,
  tournamentPlayerSkillsByRegion,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { db } from "../../db";
import { computeRatings, type RankedPlayer } from "./compute";
import { readRatingHistory } from "./history";

/** Rows per INSERT, well under Postgres' 65,535 bound parameters. */
const INSERT_CHUNK = 1000;

export type RatingRebuild = {
  matches: number;
  tracked: number;
  players: number;
  clans: number;
};

/**
 * Recompute a format's boards from the tournament mirror and replace what is
 * published, in one transaction, so a reader sees last night's board or
 * tonight's and never a half-written one. Local work only: no Wargaming call.
 */
export async function rebuildCompetitiveRatings(
  region: Region,
  format: CompetitiveFormat = CompetitiveFormat.Onslaught,
  now: number = Date.now(),
): Promise<RatingRebuild> {
  const history = await readRatingHistory(region, format);
  const { players, clans, skills } = computeRatings(history, now);
  await useCurrentNicknames(region, players);

  // The clan lineups are built from the player rows, so they take the
  // corrected names too.
  const names = new Map(players.map((p) => [p.accountId, p.nickname]));
  for (const c of clans) {
    for (const entry of c.lineup) entry.nickname = names.get(entry.accountId) ?? entry.nickname;
  }

  const playerTable = tournamentPlayerRatingsByRegion[region];
  const clanTable = tournamentClanRatingsByRegion[region];
  const skillTable = tournamentPlayerSkillsByRegion[region];
  const computedAt = new Date(now);
  await db.transaction(async (tx) => {
    await tx.delete(playerTable).where(eq(playerTable.format, format));
    await tx.delete(clanTable).where(eq(clanTable.format, format));
    await tx.delete(skillTable).where(eq(skillTable.format, format));
    for (let i = 0; i < players.length; i += INSERT_CHUNK) {
      await tx
        .insert(playerTable)
        .values(players.slice(i, i + INSERT_CHUNK).map((p) => ({ ...p, format, computedAt })));
    }
    for (let i = 0; i < clans.length; i += INSERT_CHUNK) {
      await tx
        .insert(clanTable)
        .values(clans.slice(i, i + INSERT_CHUNK).map((c) => ({ ...c, format, computedAt })));
    }
    for (let i = 0; i < skills.length; i += INSERT_CHUNK) {
      await tx
        .insert(skillTable)
        .values(skills.slice(i, i + INSERT_CHUNK).map((k) => ({ ...k, format, computedAt })));
    }
  });

  return {
    matches: history.matches.length,
    tracked: skills.length,
    players: players.length,
    clans: clans.length,
  };
}

/**
 * A roster keeps the name an account carried when it was read, which is right
 * for a bracket and wrong for a board: a player who renamed would be listed
 * under a name their profile no longer answers to. So the board takes the
 * current name wherever we track the account.
 */
async function useCurrentNicknames(region: Region, players: RankedPlayer[]): Promise<void> {
  if (players.length === 0) return;
  const table = playersByRegion[region];
  const rows = await db
    .select({ accountId: table.accountId, nickname: table.nickname })
    .from(table)
    .where(inArray(table.accountId, players.map((p) => p.accountId)));
  const current = new Map(rows.map((r) => [r.accountId, r.nickname]));
  for (const p of players) p.nickname = current.get(p.accountId) ?? p.nickname;
}
