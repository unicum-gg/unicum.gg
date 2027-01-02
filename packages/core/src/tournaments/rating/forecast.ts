import { and, asc, eq, gte, inArray, sql } from "drizzle-orm";
import {
  CompetitiveFormat,
  hasCompetitiveRating,
  tournamentForecastCallsByRegion,
  tournamentPlayerSkillsByRegion,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { db } from "../../db";
import {
  forecastAccounts,
  forecastTournament,
  isForecastable,
  type ForecastInput,
  type TournamentForecast,
} from "./forecast-model";
import {
  calledRight,
  foldTrackRecord,
  trackRecordSince,
  type ForecastTrackRecord,
  type TrackRecordRow,
} from "./forecast-record";
import { isFormatTournament } from "./history-rows";

export type { ForecastInput, TeamForecast, TournamentForecast } from "./forecast-model";
export type { CalibrationBand, ForecastTrackRecord } from "./forecast-record";

/**
 * Who the model favours in a tournament still to be decided, read from the
 * skills the nightly pass stored. The decisions (which tournaments, which
 * rosters, what field) are `forecast-model`'s; this is the read.
 */
export async function readTournamentForecast(
  region: Region,
  tournament: ForecastInput,
  format: CompetitiveFormat = CompetitiveFormat.Onslaught,
  now: number = Date.now(),
): Promise<TournamentForecast | null> {
  if (!isForecastable(region, tournament, format, now)) return null;
  const accounts = forecastAccounts(tournament);
  if (accounts.length === 0) return null;

  const table = tournamentPlayerSkillsByRegion[region];
  const rows = await db
    .select({
      accountId: table.accountId,
      mu: table.mu,
      s2: table.s2,
      lastMatchAt: table.lastMatchAt,
      computedAt: table.computedAt,
    })
    .from(table)
    .where(and(eq(table.format, format), inArray(table.accountId, accounts)));
  return forecastTournament(tournament, rows, now);
}

/** How the pre-tournament forecast did on one tournament's decided ties. */
export type TournamentForecastResult = {
  matches: number;
  correct: number;
  /** Team 1's chance before the tournament began, by tie. */
  calls: { uuid: string; team1Chance: number; team1Won: boolean }[];
};

export type ForecastRecord = {
  /** Every scored tie of the trailing year, null while too few to publish. */
  overall: ForecastTrackRecord | null;
  /** This tournament's own ties, null until one of them is decided and scored
   * by the nightly pass. */
  tournament: TournamentForecastResult | null;
};

/**
 * The trailing year of scored ties, as the tournament page and the board both
 * publish it. Null where no rating is published, or while too few are scored.
 */
export async function readForecastTrackRecord(
  region: Region,
  format: CompetitiveFormat = CompetitiveFormat.Onslaught,
  now: number = Date.now(),
): Promise<ForecastTrackRecord | null> {
  if (!hasCompetitiveRating(region)) return null;
  const table = tournamentForecastCallsByRegion[region];
  const since = trackRecordSince(now);
  const favourite = sql`greatest(${table.team1Chance}, 1 - ${table.team1Chance})`;
  const rows = await db
    .select({
      band: sql<number>`least(9, floor(${favourite} * 10))::int`,
      matches: sql<number>`count(*)::int`,
      chanceSum: sql<number>`sum(${favourite})::float8`,
      favouriteWon: sql<number>`(count(*) filter (where (${table.team1Chance} >= 0.5) = ${table.team1Won}))::int`,
    })
    .from(table)
    .where(and(eq(table.format, format), gte(table.playedAt, since)))
    .groupBy(sql`1`);
  return foldTrackRecord(rows as TrackRecordRow[], since);
}

/**
 * How often the forecast is right, on the tournament's own ties and over the
 * trailing year. Offered on every tournament of the format, settled or not: a
 * forecast is only worth reading beside its record, and a settled tournament
 * is where the record is checked. Null where no forecast exists at all.
 */
export async function readForecastRecord(
  region: Region,
  tournament: { id: number; gameModes: readonly string[]; maxPlayersInTeam: number },
  format: CompetitiveFormat = CompetitiveFormat.Onslaught,
  now: number = Date.now(),
): Promise<ForecastRecord | null> {
  if (!hasCompetitiveRating(region) || !isFormatTournament(format, tournament)) return null;
  const table = tournamentForecastCallsByRegion[region];
  const [overall, own] = await Promise.all([
    readForecastTrackRecord(region, format, now),
    db
      .select({ uuid: table.matchUuid, team1Chance: table.team1Chance, team1Won: table.team1Won })
      .from(table)
      .where(and(eq(table.format, format), eq(table.tournamentId, tournament.id)))
      .orderBy(asc(table.playedAt)),
  ]);

  return {
    overall,
    tournament:
      own.length === 0
        ? null
        : { matches: own.length, correct: own.filter(calledRight).length, calls: own },
  };
}
