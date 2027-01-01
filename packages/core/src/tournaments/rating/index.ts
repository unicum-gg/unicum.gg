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
import { applyCurrentNicknames, computeRatings } from "./compute";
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
  applyCurrentNicknames(players, clans, await currentNicknames(region, players));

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

/** The current name of every ranked account we track, by account id. */
async function currentNicknames(
  region: Region,
  players: { accountId: number }[],
): Promise<Map<number, string>> {
  if (players.length === 0) return new Map();
  const table = playersByRegion[region];
  const rows = await db
    .select({ accountId: table.accountId, nickname: table.nickname })
    .from(table)
    .where(inArray(table.accountId, players.map((p) => p.accountId)));
  return new Map(rows.map((r) => [r.accountId, r.nickname]));
}
