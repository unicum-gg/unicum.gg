import { sql } from "drizzle-orm";
import {
  bigint,
  index,
  integer,
  pgTable,
  timestamp,
} from "drizzle-orm/pg-core";
import { Region } from "@unicum.gg/wargaming";

/**
 * How many tanks a player has played, by tier: one row per account, written
 * every time the snapshot path reads their tanks.
 *
 * Denormalised for the reason `*_player_marks` is: the tanks themselves live
 * in `*_tank_snapshots`, and counting them per player is a walk of the largest
 * table we have. Here the count is free, because every path that fetches an
 * account's `tanks/stats` ends in `recordCurrentSnapshot` holding the whole
 * list, so the board is as fresh as the pipeline and covers every account it
 * reaches, unlike the marks, which wait on the portal.
 *
 * "Played" is what Wargaming can tell a stranger: a tank with a stats record
 * and at least one battle in it, which includes tanks sold since. What an
 * account HOLDS today is `*_player_garage`, readable only for the accounts
 * that signed in or run the mod, and the board shows it beside this count
 * where it exists rather than ranking on it.
 */
export function makePlayerTanksTable(region: string) {
  return pgTable(
    `${region}_player_tanks`,
    {
      accountId: bigint("account_id", { mode: "number" }).primaryKey(),
      // Tanks played at each tier, index `i` holding tier `i + 1`
      // (`tankCountAtTier` is the reader). An array for the reason the marks
      // tallies are: the tiers are Wargaming's to extend.
      tanksByTier: integer("tanks_by_tier").array().notNull().default([]),
      // The same tally summed, stored because the board's whole ordering is
      // `ORDER BY tanks_total DESC` and summing an array per row to sort two
      // million of them is the read this table exists to avoid.
      tanksTotal: integer("tanks_total").notNull().default(0),
      // The account's lifetime battles at the reading, for the board's floor,
      // kept local for the reason `*_player_marks.battles` is.
      battles: integer("battles").notNull().default(0),
      // When the tanks were read.
      measuredAt: timestamp("measured_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
    },
    (t) => [
      // The board's ordering, partial for the board's own predicate.
      index(`${region}_player_tanks_total_idx`)
        .on(t.tanksTotal.desc())
        .where(sql`${t.tanksTotal} > 0`),
    ],
  );
}

export type PlayerTanksTable = ReturnType<typeof makePlayerTanksTable>;
export type PlayerTanksRow = PlayerTanksTable["$inferSelect"];
export type NewPlayerTanks = PlayerTanksTable["$inferInsert"];

export const playerTanksByRegion: Record<Region, PlayerTanksTable> = {
  [Region.EU]: makePlayerTanksTable(Region.EU),
  [Region.NA]: makePlayerTanksTable(Region.NA),
  [Region.ASIA]: makePlayerTanksTable(Region.ASIA),
  [Region.CN]: makePlayerTanksTable(Region.CN),
  [Region.RU]: makePlayerTanksTable(Region.RU),
};
