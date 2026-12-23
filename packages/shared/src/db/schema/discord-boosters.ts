import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * The Discord accounts boosting our server, and since when.
 *
 * Discord holds this (a member's `premium_since`) and answers it only for one
 * member at a time, so it is copied here for the one reader that needs it in
 * bulk and fast: the player profile, which wears a booster crest while its
 * owner's linked Discord account boosts. Written by the member identity pass
 * (`@unicum.gg/core/discord/member-identity`), hourly and on the bot's word
 * when a boost starts or stops; a row is deleted when the boost ends, so the
 * table only ever holds the boosts running now.
 *
 * Keyed on the Discord account rather than the unicum.gg user: one Discord
 * account may be linked from several, and the boost is the Discord account's.
 */
export const discordBoosters = pgTable("discord_boosters", {
  discordUserId: text("discord_user_id").primaryKey(),
  since: timestamp("since", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
