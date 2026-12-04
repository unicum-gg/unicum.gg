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

/**
 * What each clan with room for one more looks like from the inside, one row per
 * clan, recomputed hourly by the top-clans cron.
 *
 * The figures describe the ACTIVE members only (those with battles in the last
 * thirty days, `RECRUITMENT_ACTIVE_BATTLES_30D`), never the roster: a clan's
 * roster carries every account that stopped playing in 2019 and never left, so
 * a roster median says what the clan was rather than who a recruit would be
 * playing with. A median rather than the battle-weighted mean the leaderboards
 * use, because the question here is "where would I sit among them", and one
 * member with two hundred thousand battles pulls a weighted mean wherever he is.
 *
 * Only clans that can take somebody are kept (`members_count` under the game's
 * cap), which is the whole population the finder reads, so the table holds no
 * row it would have to filter out at read time.
 */
export function makeClanRecruitmentTable(region: string) {
  return pgTable(
    `${region}_clan_recruitment`,
    {
      clanId: bigint("clan_id", { mode: "number" }).primaryKey(),
      tag: text("tag").notNull(),
      name: text("name").notNull(),
      color: text("color").notNull(),
      emblem: text("emblem"),
      languages: text("languages").array().notNull().default([]),
      membersCount: integer("members_count").notNull(),
      activeMembers: integer("active_members").notNull(),
      // Medians over the active members, one per rating metric, plus the win
      // rate (a fraction) and the thirty-day battle count, which is the clan's
      // rhythm.
      wn7: real("wn7"),
      wn8: real("wn8"),
      wnx: real("wnx"),
      pr: real("pr"),
      wtr: real("wtr"),
      winrate: real("winrate"),
      battles30d: real("battles_30d"),
      // Medians of the active members' 30-day WN ratings, the clan as it plays
      // now rather than over its members' careers. No PR or WTR: neither exists
      // over a window.
      wn730d: real("wn7_30d"),
      wn830d: real("wn8_30d"),
      wnx30d: real("wnx_30d"),
      // Stronghold battles over the last thirty days, every tier and Advances
      // summed, read off the materialized stronghold board. Zero is an answer
      // (the clan does not play it), not a gap.
      strongholdBattles30d: integer("stronghold_battles_30d")
        .notNull()
        .default(0),
      // Copied off the clan row: how it takes members and its minimums, null
      // for a clan not refreshed since we started keeping them.
      recruitingPolicy: text("recruiting_policy"),
      recruitingMinWinrate: real("recruiting_min_winrate"),
      recruitingMinBattles: integer("recruiting_min_battles"),
      computedAt: timestamp("computed_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
    },
    (t) => [
      index(`${region}_clan_recruitment_languages_idx`).using(
        "gin",
        t.languages,
      ),
    ],
  );
}

export type ClanRecruitmentTable = ReturnType<typeof makeClanRecruitmentTable>;

export const clanRecruitmentByRegion: Record<Region, ClanRecruitmentTable> = {
  [Region.EU]: makeClanRecruitmentTable(Region.EU),
  [Region.NA]: makeClanRecruitmentTable(Region.NA),
  [Region.ASIA]: makeClanRecruitmentTable(Region.ASIA),
  [Region.CN]: makeClanRecruitmentTable(Region.CN),
  [Region.RU]: makeClanRecruitmentTable(Region.RU),
};

/**
 * Every account playing without a clan, one row per account, recomputed hourly
 * by the top-players cron.
 *
 * Copied off `*_players` rather than read from it at request time, for the one
 * column the player row does not have: the LANGUAGE, inferred from the clans the
 * player was in before, through `scoreLanguageStints` exactly like every other
 * surface that names a player's language. An account that was never in a clan
 * has no inferred language and keeps an empty array, which the finder reads as
 * "unknown" rather than as "speaks nothing".
 */
export function makeClanlessPlayersTable(region: string) {
  return pgTable(
    `${region}_clanless_players`,
    {
      accountId: bigint("account_id", { mode: "number" }).primaryKey(),
      nickname: text("nickname").notNull(),
      battles: integer("battles").notNull(),
      battles30d: integer("battles_30d"),
      winrate: real("winrate"),
      wn7: real("wn7"),
      wn8: real("wn8"),
      wnx: real("wnx"),
      pr: real("pr"),
      wtr: real("wtr"),
      // The player's own 30-day WN ratings, null once their last battle is
      // older than the window (the stored value is then a past window's) and
      // under `RECRUITMENT_ACTIVE_BATTLES_30D` battles in it (too few to read).
      wn730d: real("wn7_30d"),
      wn830d: real("wn8_30d"),
      wnx30d: real("wnx_30d"),
      lastBattleAt: timestamp("last_battle_at", { withTimezone: true }),
      languages: text("languages").array().notNull().default([]),
      // The clan the player last left, for the "previously in" line: a recruit
      // is read by where they come from as much as by their numbers.
      lastClanTag: text("last_clan_tag"),
      lastClanColor: text("last_clan_color"),
      // When the player left that clan, which is how long they have been
      // without one: the "clanless for" a recruiter reads first. Null for a
      // player never in a clan.
      lastClanLeftAt: timestamp("last_clan_left_at", { withTimezone: true }),
      // Career battles in the three clan modes, off the latest snapshot. Career
      // and never recent on purpose: a player with no clan cannot play any of
      // them, so a thirty-day count would be zero for everyone on this board,
      // and what a recruiter wants to know is whether they ever took part.
      skirmishBattles: integer("skirmish_battles").notNull().default(0),
      advancesBattles: integer("advances_battles").notNull().default(0),
      clanWarsBattles: integer("clan_wars_battles").notNull().default(0),
      computedAt: timestamp("computed_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
    },
    (t) => [
      index(`${region}_clanless_players_languages_idx`).using(
        "gin",
        t.languages,
      ),
    ],
  );
}

export type ClanlessPlayersTable = ReturnType<typeof makeClanlessPlayersTable>;

export const clanlessPlayersByRegion: Record<Region, ClanlessPlayersTable> = {
  [Region.EU]: makeClanlessPlayersTable(Region.EU),
  [Region.NA]: makeClanlessPlayersTable(Region.NA),
  [Region.ASIA]: makeClanlessPlayersTable(Region.ASIA),
  [Region.CN]: makeClanlessPlayersTable(Region.CN),
  [Region.RU]: makeClanlessPlayersTable(Region.RU),
};
