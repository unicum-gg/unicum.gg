import {
  bigint,
  index,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { Region } from "@unicum.gg/wargaming";

/**
 * Each account's languages, inferred from its clan history (plus the ones a
 * supporter chose), one row per account holding at least one.
 *
 * The inference reads a jsonb history per account, which is cheap for a few
 * thousand and a gigabyte for the million accounts a language board has to
 * consider. So it is kept here and maintained incrementally
 * (`refreshPlayerLanguages`): the histories written since the last pass every
 * hour, everything once a week, since the current stint's weight grows with
 * time even when nothing is rewritten. The boards then join it instead of
 * inferring on the spot, which is what let the lifetime language board drop
 * the region-wide top-10,000 pool it used to be cut from.
 */
export function makePlayerLanguagesTable(region: string) {
  return pgTable(
    `${region}_player_languages`,
    {
      accountId: bigint("account_id", { mode: "number" }).primaryKey(),
      /** Inferred first, then chosen, each code once. Never empty. */
      languages: text("languages").array().notNull(),
      /**
       * The `fetched_at` of the history this was inferred from, null for an
       * account with chosen languages and no history. Its maximum is the
       * watermark of the next incremental pass.
       */
      historyFetchedAt: timestamp("history_fetched_at", { withTimezone: true }),
      /** When this row was last inferred. */
      computedAt: timestamp("computed_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
    },
    (t) => [
      index(`${region}_player_languages_history_fetched_at_idx`).on(
        t.historyFetchedAt,
      ),
      // What the hourly board sync reads the rows a pass changed by.
      index(`${region}_player_languages_computed_at_idx`).on(t.computedAt),
    ],
  );
}

export type PlayerLanguagesTable = ReturnType<typeof makePlayerLanguagesTable>;

export const playerLanguagesByRegion: Record<Region, PlayerLanguagesTable> = {
  [Region.EU]: makePlayerLanguagesTable(Region.EU),
  [Region.NA]: makePlayerLanguagesTable(Region.NA),
  [Region.ASIA]: makePlayerLanguagesTable(Region.ASIA),
  [Region.CN]: makePlayerLanguagesTable(Region.CN),
  [Region.RU]: makePlayerLanguagesTable(Region.RU),
};

/**
 * Where each region's full pass over `*_player_languages` stands. In Postgres
 * for `window_refresh_state`'s reason (a Redis key with no TTL is evicted like
 * any other), one row per region.
 *
 * The full pass takes 26 minutes on EU, long enough for a redeploy to land in
 * the middle, and a half-written table read as complete would drop every
 * account it had not reached from the language boards. So the pass records
 * how far it got after every batch and the next tick resumes from there, and
 * the boards are only rebuilt once one pass has ever finished.
 */
export const playerLanguagesState = pgTable("player_languages_state", {
  /** A `Region`. */
  region: text("region").primaryKey(),
  /** When the last full pass finished, null until one has. */
  fullPassAt: timestamp("full_pass_at", { withTimezone: true }),
  /** The last account id a running full pass has written, null between passes. */
  fullPassCursor: bigint("full_pass_cursor", { mode: "number" }),
  /**
   * When `*_player_ratings` was last brought in line with this table and the
   * players, so the next sync reads only what was written since.
   */
  ratingsSyncedAt: timestamp("ratings_synced_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
