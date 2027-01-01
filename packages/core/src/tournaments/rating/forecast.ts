import { and, eq, inArray } from "drizzle-orm";
import { CompetitiveFormat, tournamentPlayerSkillsByRegion } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { db } from "../../db";
import {
  forecastAccounts,
  forecastTournament,
  isForecastable,
  type ForecastInput,
  type TournamentForecast,
} from "./forecast-model";

export type { ForecastInput, TeamForecast, TournamentForecast } from "./forecast-model";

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
