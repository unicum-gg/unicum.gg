import {
  bigint,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { Region } from "@unicum.gg/wargaming";

/**
 * The competitive rating's published board, one row per ranked player and
 * format (`CompetitiveFormat`). Rebuilt whole by the nightly pass from the
 * tournament mirror (`@unicum.gg/core/tournaments/rating`), so nothing here is
 * a source of truth: dropping the table loses one night.
 *
 * Only RANKED players are stored (`COMPETITIVE_MIN_MATCHES` and a match inside
 * `COMPETITIVE_ACTIVE_DAYS`), which is the board a reader sees, about a
 * thousand rows on EU rather than the sixteen thousand accounts the model
 * tracks.
 */
export function makeTournamentPlayerRatingsTable(region: string) {
  return pgTable(
    `${region}_tournament_player_ratings`,
    {
      format: text("format").notNull(),
      rank: integer("rank").notNull(),
      accountId: bigint("account_id", { mode: "number" }).notNull(),
      // The current name when we track the account, else the newest roster's.
      nickname: text("nickname").notNull(),
      // The clan the player entered the most matches under, as the roster
      // attribution read it (`tournament_teams.clan_id`), not their clan today.
      clanId: bigint("clan_id", { mode: "number" }),
      rating: integer("rating").notNull(),
      peak: integer("peak").notNull(),
      matches: integer("matches").notNull(),
      wins: integer("wins").notNull(),
      lastMatchAt: timestamp("last_match_at", { withTimezone: true }).notNull(),
      lastTournamentId: bigint("last_tournament_id", { mode: "number" }).notNull(),
      lastTeamTitle: text("last_team_title").notNull(),
      computedAt: timestamp("computed_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (t) => [
      primaryKey({ columns: [t.format, t.accountId] }),
      index(`${region}_tournament_player_ratings_rank_idx`).on(t.format, t.rank),
    ],
  );
}

export type TournamentPlayerRatingsTable = ReturnType<typeof makeTournamentPlayerRatingsTable>;

export const tournamentPlayerRatingsByRegion: Record<Region, TournamentPlayerRatingsTable> = {
  [Region.EU]: makeTournamentPlayerRatingsTable(Region.EU),
  [Region.NA]: makeTournamentPlayerRatingsTable(Region.NA),
  [Region.ASIA]: makeTournamentPlayerRatingsTable(Region.ASIA),
  [Region.CN]: makeTournamentPlayerRatingsTable(Region.CN),
  [Region.RU]: makeTournamentPlayerRatingsTable(Region.RU),
};

/** One player of a clan's ranked lineup, as stored on the clan row. */
export type TournamentClanLineupEntry = {
  accountId: number;
  nickname: string;
  rating: number;
  rank: number;
};

/**
 * The clan half: a clan is ranked on the mean of its `COMPETITIVE_CLAN_LINEUP`
 * best ranked players, so it needs that many. The lineup is stored on the row
 * because it is what the board shows and it is derived from the player board of
 * the same pass, so the two cannot disagree.
 */
export function makeTournamentClanRatingsTable(region: string) {
  return pgTable(
    `${region}_tournament_clan_ratings`,
    {
      format: text("format").notNull(),
      rank: integer("rank").notNull(),
      clanId: bigint("clan_id", { mode: "number" }).notNull(),
      rating: integer("rating").notNull(),
      // Every ranked player the clan holds, the lineup being the best of them.
      players: integer("players").notNull(),
      lineup: jsonb("lineup").$type<TournamentClanLineupEntry[]>().notNull(),
      computedAt: timestamp("computed_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (t) => [
      primaryKey({ columns: [t.format, t.clanId] }),
      index(`${region}_tournament_clan_ratings_rank_idx`).on(t.format, t.rank),
    ],
  );
}

export type TournamentClanRatingsTable = ReturnType<typeof makeTournamentClanRatingsTable>;

export const tournamentClanRatingsByRegion: Record<Region, TournamentClanRatingsTable> = {
  [Region.EU]: makeTournamentClanRatingsTable(Region.EU),
  [Region.NA]: makeTournamentClanRatingsTable(Region.NA),
  [Region.ASIA]: makeTournamentClanRatingsTable(Region.ASIA),
  [Region.CN]: makeTournamentClanRatingsTable(Region.CN),
  [Region.RU]: makeTournamentClanRatingsTable(Region.RU),
};

/**
 * The model's estimate of EVERY account the nightly pass tracks, ranked or not:
 * a forecast on a match about to be played needs both rosters, and most of a
 * roster is players too new or too idle to be on the board. Stored as the model
 * holds them at their last match (`mu`, the variance `s2`), so a reader decays
 * them to its own instant. Rebuilt whole with the boards, in the same
 * transaction (migration `0184`).
 */
export function makeTournamentPlayerSkillsTable(region: string) {
  return pgTable(
    `${region}_tournament_player_skills`,
    {
      format: text("format").notNull(),
      accountId: bigint("account_id", { mode: "number" }).notNull(),
      mu: doublePrecision("mu").notNull(),
      s2: doublePrecision("s2").notNull(),
      matches: integer("matches").notNull(),
      lastMatchAt: timestamp("last_match_at", { withTimezone: true }).notNull(),
      computedAt: timestamp("computed_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (t) => [primaryKey({ columns: [t.format, t.accountId] })],
  );
}

export type TournamentPlayerSkillsTable = ReturnType<typeof makeTournamentPlayerSkillsTable>;

export const tournamentPlayerSkillsByRegion: Record<Region, TournamentPlayerSkillsTable> = {
  [Region.EU]: makeTournamentPlayerSkillsTable(Region.EU),
  [Region.NA]: makeTournamentPlayerSkillsTable(Region.NA),
  [Region.ASIA]: makeTournamentPlayerSkillsTable(Region.ASIA),
  [Region.CN]: makeTournamentPlayerSkillsTable(Region.CN),
  [Region.RU]: makeTournamentPlayerSkillsTable(Region.RU),
};

/**
 * Every decided 7v7 Onslaught tie as the forecast called it BEFORE its
 * tournament began: the skills frozen at the tournament's first match, scored
 * against the result. It is what lets the site say how often its forecasts are
 * right instead of asking to be believed, on the tournament's own page and over
 * the trailing year. Rebuilt whole with the boards, in the same transaction
 * (migration `0185`). Only ties the forecast would have shown are stored: a
 * roster under seven, or two sides nobody has rated, has no row.
 */
export function makeTournamentForecastCallsTable(region: string) {
  return pgTable(
    `${region}_tournament_forecast_calls`,
    {
      format: text("format").notNull(),
      tournamentId: bigint("tournament_id", { mode: "number" }).notNull(),
      matchUuid: text("match_uuid").notNull(),
      team1Chance: doublePrecision("team1_chance").notNull(),
      team1Won: boolean("team1_won").notNull(),
      playedAt: timestamp("played_at", { withTimezone: true }).notNull(),
      computedAt: timestamp("computed_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (t) => [
      primaryKey({ columns: [t.format, t.tournamentId, t.matchUuid] }),
      index(`${region}_tournament_forecast_calls_played_idx`).on(t.format, t.playedAt),
    ],
  );
}

export type TournamentForecastCallsTable = ReturnType<typeof makeTournamentForecastCallsTable>;

export const tournamentForecastCallsByRegion: Record<Region, TournamentForecastCallsTable> = {
  [Region.EU]: makeTournamentForecastCallsTable(Region.EU),
  [Region.NA]: makeTournamentForecastCallsTable(Region.NA),
  [Region.ASIA]: makeTournamentForecastCallsTable(Region.ASIA),
  [Region.CN]: makeTournamentForecastCallsTable(Region.CN),
  [Region.RU]: makeTournamentForecastCallsTable(Region.RU),
};
