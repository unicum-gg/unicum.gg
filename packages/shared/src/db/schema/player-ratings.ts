import {
  bigint,
  index,
  integer,
  pgTable,
  real,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { Region } from "@unicum.gg/wargaming";

// Materialized language board of a region: every account with the lifetime
// board's battle floor and at least one language, one row each (the table is
// read exclusively with a language filter). Rebuilt hourly by the top-players
// cron from `*_player_languages`, so the by-language board is a cheap indexed
// read (filter on `languages`, order by the metric column) instead of joining
// the players to their languages per (language, metric).
export function makePlayerRatingsTable(region: string) {
  return pgTable(
    `${region}_player_ratings`,
    {
      accountId: bigint("account_id", { mode: "number" }).primaryKey(),
      nickname: text("nickname").notNull(),
      battles: integer("battles").notNull(),
      // Lifetime win rate (0..1), carried so the by-language board can show a
      // win-rate column without a join back to the players table.
      winrate: real("winrate"),
      wn7: real("wn7"),
      wn8: real("wn8"),
      wnx: real("wnx"),
      pr: real("pr"),
      wtr: real("wtr"),
      // Inferred from the account's clan history (time-weighted language
      // scores). Always non-empty for stored rows. Board filters
      // `$lang = ANY(languages)`; strict = `languages = ARRAY[$lang]`.
      languages: text("languages").array().notNull().default([]),
      clanTag: text("clan_tag"),
      clanColor: text("clan_color"),
      computedAt: timestamp("computed_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
    },
    (t) => [
      // The board's selective predicate is the language filter; GIN serves the
      // `$lang = ANY(languages)` (= `languages @> ARRAY[$lang]`) containment.
      index(`${region}_player_ratings_languages_idx`)
        .using("gin", t.languages),
      // The board's freshness is the newest row: a pass rewrites only the
      // rows that changed.
      index(`${region}_player_ratings_computed_at_idx`).on(t.computedAt),
    ],
  );
}

export type PlayerRatingsTable = ReturnType<typeof makePlayerRatingsTable>;

export const playerRatingsByRegion: Record<Region, PlayerRatingsTable> = {
  [Region.EU]: makePlayerRatingsTable(Region.EU),
  [Region.NA]: makePlayerRatingsTable(Region.NA),
  [Region.ASIA]: makePlayerRatingsTable(Region.ASIA),
  [Region.CN]: makePlayerRatingsTable(Region.CN),
  [Region.RU]: makePlayerRatingsTable(Region.RU),
};
