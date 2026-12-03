import {
  bigint,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { Region } from "@unicum.gg/wargaming";

/**
 * The 30-day twin of `*_clan_ratings`: every clan's form over the last thirty
 * days, one row per (clan, metric), rewritten hourly by the top-clans cron.
 *
 * The clan board's 30-day window used to exist as the home page's top thirty
 * alone (`*_top_clans`, period `30d`), which cannot be filtered by language: a
 * language slice of thirty rows is a handful of clans or none. Materialising
 * every clan that clears the window's floors is what lets `/clans` offer the
 * window under its language filter as `/players` does, and the home board now
 * reads its candidates from here too, so the two cannot disagree.
 *
 * A member counts when they fought `MEMBER_ACTIVE_FLOOR` battles inside the
 * window. A WN figure is the window's own; PR and WTR, which have no value over
 * a window, are the current figure of the members who were active in it.
 */
export function makeClanMonthRatingsTable(region: string) {
  return pgTable(
    `${region}_clan_month_ratings`,
    {
      metric: text("metric").notNull(),
      clanId: bigint("clan_id", { mode: "number" }).notNull(),
      tag: text("tag").notNull(),
      name: text("name").notNull(),
      color: text("color").notNull(),
      emblem: text("emblem"),
      languages: text("languages").array().notNull().default([]),
      // Declared member count, from `clans.members_count`.
      membersCount: integer("members_count").notNull(),
      // Members we track with any battle on record, the roster the lifetime
      // board's floor is applied to.
      trackedMembersCount: integer("tracked_members_count").notNull(),
      // Members active inside the window with a value for THIS metric.
      ratedMembersCount: integer("rated_members_count").notNull(),
      // Battle-weighted mean over those members, weighted by their 30-day battles.
      avgValue: numeric("avg_value").notNull(),
      // Their battles inside the window, the weight behind the mean.
      battles: integer("battles").notNull(),
      // Their win rate inside the window (0..1).
      winrate: real("winrate"),
      computedAt: timestamp("computed_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
    },
    (t) => [
      primaryKey({ columns: [t.metric, t.clanId] }),
      index(`${region}_clan_month_ratings_metric_avg_idx`).on(
        t.metric,
        t.avgValue.desc(),
      ),
    ],
  );
}

export type ClanMonthRatingsTable = ReturnType<typeof makeClanMonthRatingsTable>;

export const clanMonthRatingsByRegion: Record<Region, ClanMonthRatingsTable> = {
  [Region.EU]: makeClanMonthRatingsTable(Region.EU),
  [Region.NA]: makeClanMonthRatingsTable(Region.NA),
  [Region.ASIA]: makeClanMonthRatingsTable(Region.ASIA),
  [Region.CN]: makeClanMonthRatingsTable(Region.CN),
  [Region.RU]: makeClanMonthRatingsTable(Region.RU),
};
