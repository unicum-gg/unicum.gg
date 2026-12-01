import { asc, eq } from "drizzle-orm";
import {
  CompetitiveFormat,
  clansByRegion,
  tournamentClanRatingsByRegion,
  tournamentPlayerRatingsByRegion,
  type TournamentClanLineupEntry,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { db } from "../../db";

export type CompetitivePlayerRow = {
  rank: number;
  account_id: number;
  nickname: string;
  clan_id: number | null;
  clan_tag: string | null;
  clan_color: string | null;
  rating: number;
  peak: number;
  matches: number;
  wins: number;
  last_match_at: Date;
  last_tournament_id: number;
  last_team_title: string;
};

export type CompetitiveClanRow = {
  rank: number;
  clan_id: number;
  tag: string;
  name: string;
  color: string;
  emblem: string;
  rating: number;
  players: number;
  lineup: { account_id: number; nickname: string; rating: number; rank: number }[];
};

/**
 * The published player board, whole and in rank order: about a thousand rows
 * on EU, so it ships in one response and pages in the browser like the other
 * section boards. The clan is joined at read time, so a clan that renames reads
 * under its current tag.
 */
export async function readCompetitivePlayers(
  region: Region,
  format: CompetitiveFormat = CompetitiveFormat.Onslaught,
): Promise<{ rows: CompetitivePlayerRow[]; computedAt: Date | null }> {
  const t = tournamentPlayerRatingsByRegion[region];
  const c = clansByRegion[region];
  const rows = await db
    .select({
      rank: t.rank,
      account_id: t.accountId,
      nickname: t.nickname,
      clan_id: t.clanId,
      clan_tag: c.tag,
      clan_color: c.color,
      rating: t.rating,
      peak: t.peak,
      matches: t.matches,
      wins: t.wins,
      last_match_at: t.lastMatchAt,
      last_tournament_id: t.lastTournamentId,
      last_team_title: t.lastTeamTitle,
      computed_at: t.computedAt,
    })
    .from(t)
    .leftJoin(c, eq(c.id, t.clanId))
    .where(eq(t.format, format))
    .orderBy(asc(t.rank));
  return {
    rows: rows.map(({ computed_at: _, ...r }) => r),
    computedAt: rows[0]?.computed_at ?? null,
  };
}

/** The published clan board, in rank order. Clans we no longer hold are dropped. */
export async function readCompetitiveClans(
  region: Region,
  format: CompetitiveFormat = CompetitiveFormat.Onslaught,
): Promise<{ rows: CompetitiveClanRow[]; computedAt: Date | null }> {
  const t = tournamentClanRatingsByRegion[region];
  const c = clansByRegion[region];
  const rows = await db
    .select({
      rank: t.rank,
      clan_id: t.clanId,
      tag: c.tag,
      name: c.name,
      color: c.color,
      emblem: c.emblem,
      rating: t.rating,
      players: t.players,
      lineup: t.lineup,
      computed_at: t.computedAt,
    })
    .from(t)
    .innerJoin(c, eq(c.id, t.clanId))
    .where(eq(t.format, format))
    .orderBy(asc(t.rank));
  return {
    rows: rows.map(({ computed_at: _, lineup, ...r }) => ({
      ...r,
      lineup: lineup.map((p: TournamentClanLineupEntry) => ({
        account_id: p.accountId,
        nickname: p.nickname,
        rating: p.rating,
        rank: p.rank,
      })),
    })),
    computedAt: rows[0]?.computed_at ?? null,
  };
}
