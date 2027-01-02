import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { Region } from "@unicum.gg/wargaming";

export function makeClansTable(region: string) {
  return pgTable(
    `${region}_clans`,
    {
      id: bigint("id", { mode: "number" }).primaryKey(),
      tag: text("tag").notNull(),
      tagLower: text("tag_lower").notNull(),
      name: text("name").notNull(),
      color: text("color").notNull(),
      emblem: text("emblem").notNull(),
      motto: text("motto").notNull(),
      descriptionHtml: text("description_html").notNull(),
      membersCount: integer("members_count").notNull(),
      leaderId: bigint("leader_id", { mode: "number" }).notNull(),
      leaderName: text("leader_name").notNull(),
      creatorId: bigint("creator_id", { mode: "number" }).notNull(),
      creatorName: text("creator_name").notNull(),
      createdAtWg: timestamp("created_at_wg", { withTimezone: true }).notNull(),
      // WG reports a clan that has ended with `is_clan_disbanded` set and every
      // visible field blanked (`tag: ""`, `name: ""`, 0 members), which is a
      // different answer from the `null` it gives for an id it never issued: one
      // is a clan that ended, the other a clan that never was. Only the first
      // lands here, and the row keeps everything we last saw, so the frozen row
      // IS the archive.
      isDisbanded: boolean("is_disbanded").notNull().default(false),
      // When we first saw it reported as disbanded, which is not the day it
      // happened: WG does not say. Kept because it orders two archive rows that
      // held the same tag, and resolving a tag has to pick the newest of them.
      disbandedAt: timestamp("disbanded_at", { withTimezone: true }),
      languages: text("languages").array().notNull().default([]),
      // How the clan takes members and what it asks of them, off the same
      // portal call as the languages (`ClanRecruiting` in `clans/recruitment`).
      // Null until the clan's first refresh since migration 0164, and kept
      // when a portal call fails, so a blip never reads as "anyone may join".
      recruitingPolicy: text("recruiting_policy"),
      recruitingMinWinrate: real("recruiting_min_winrate"),
      recruitingMinBattles: integer("recruiting_min_battles"),
      firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
        .notNull()
        .defaultNow(),
      // When the FULL clan refresh last ran: info, roster, events, Global Map.
      // The backfill's due-scan reads this, and the clan header shows it as
      // "updated", so anything that stamps it is claiming all of the above is
      // fresh.
      lastRefreshedAt: timestamp("last_refreshed_at", { withTimezone: true }),
      // When the recent-events feed alone was last pulled. Separate from
      // `last_refreshed_at` because the events refresh fires from any page hit,
      // crawlers included, and used to stamp that column instead: a crawled clan
      // therefore looked freshly refreshed to the backfill scan and got skipped,
      // forever, while only its event feed had actually been updated.
      eventsRefreshedAt: timestamp("events_refreshed_at", {
        withTimezone: true,
      }),
      // When the PORTAL half of a clan read last answered: `languages` and the
      // recruiting policy, which live on the portal and nowhere else.
      //
      // Its own column for `events_refreshed_at`'s reason one line up, and the
      // arithmetic is the point. The rotation paid the portal twice per clan,
      // one `clanPortalLookup` and one events pull, and measured on Europe
      // 2027-01-02 that is 120,714 requests a day against a bucket of about one
      // a second, so the realm answered for 1,521 of its 13,987 clans at 30+
      // members inside their own day. Neither field the lookup buys has a
      // window anywhere on the site: the clan page draws the language flags and
      // the recruiting policy as facts with no date beside them, because
      // neither moves. So it is read on `CLAN_PORTAL_CADENCE_MS` (30 days)
      // rather than on every cycle, which is 7,717 requests a day for the same
      // two columns.
      //
      // Null is "never", which is due, and that is what it is for: a clan the
      // id-space walk wrote reached the table through `skipPortal`, which
      // leaves both columns untouched on purpose, so 83,380 Europe rows hold no
      // portal read at all and would otherwise keep an empty language list for
      // the life of the row. Deliberately not derived from `languages` being
      // empty, which is ALSO what a clan declaring no language looks like: a
      // condition that cannot tell an absence from an answer is not a check.
      portalRefreshedAt: timestamp("portal_refreshed_at", {
        withTimezone: true,
      }),
      // When the rotation should next ask about this clan's Clan Wars.
      //
      // A queue in a column like `stronghold_due_at` below, and for the same
      // reason. Measured on Europe 2027-01-02, 95.4% of the rotation's
      // `globalmap/claninfo` calls came back empty: 10,623 of 231,509 living
      // clans carry a Clan Wars battle or a province at all, from 30.3% at 30+
      // members down to 0.9% of one-man clans. A clan ON the map is stamped due
      // at once and keeps its call every cycle, since its Elo and provinces
      // move between any two reads; one off it waits a fortnight. Never written
      // from a null answer, because `fetchClanGlobalMap` returns null for a
      // realm-wide outage as well as for a clan with nothing, and pushing the
      // date out on an outage would put a whole catalogue to sleep (see
      // `clanGlobalMapDueAt`).
      //
      // Epoch so every existing row is immediately due, which IS today's
      // behaviour: this gates a call inside the rotation's loop rather than
      // claiming clans of its own, so it can never ask for more work than the
      // rotation was already doing.
      globalMapDueAt: timestamp("global_map_due_at", { withTimezone: true })
        .notNull()
        .default(sql`'epoch'`),
      // When this clan's Stronghold record is next due for a sample. Written by
      // whoever last recorded a snapshot, from the activity cadence in
      // `clans/stronghold-policy`. This column IS the stronghold cron's queue
      // (same trick as `players.due_at`): claiming is an indexed range scan, and
      // a restart loses nothing because the schedule lives in the table.
      //
      // Deliberately NOT `last_refreshed_at`: that one means "the full clan
      // refresh ran", and the events refresh (fired by any page hit, crawlers
      // included) stamps it without going anywhere near the Stronghold host,
      // which is exactly how heavily-crawled clans stayed invisible to the
      // backfill and froze. Defaults to epoch so every existing row is
      // immediately due and the first sweep seeds the real cadence.
      strongholdDueAt: timestamp("stronghold_due_at", { withTimezone: true })
        .notNull()
        .default(new Date(0)),
      // Materialized distinct battle-having vehicle count, written back each
      // time the (heavy) /vehicles aggregation runs, so the clan page can show
      // "Tanks (N)" up front without re-running the ~300M-row DISTINCT ON.
      vehiclesCount: integer("vehicles_count"),
      // Tournament honours, the clan twin of the columns on the player row and
      // there for the same reason: the crest is drawn beside a tag on every
      // board, and resolving it would walk the archive's rosters on each
      // render. A clan wins a tournament when a team ATTRIBUTED to it wins one,
      // which is the `clan_id` the mirror resolves from the roster as of the
      // day it was played (see tournaments/clans).
      tournamentWins: integer("tournament_wins").notNull().default(0),
      tournamentFeaturedWins: integer("tournament_featured_wins")
        .notNull()
        .default(0),
      tournamentBestTitle: text("tournament_best_title"),
      tournamentBestAt: timestamp("tournament_best_at", { withTimezone: true }),
    },
    (t) => [
      // Partial on live clans, because a tag is only unique among the clans
      // still holding one: WG frees a disbanded clan's tag and anyone may take
      // it. Unconditional, this index refused the new holder's INSERT (the
      // upsert resolves on `id`, so a `tag_lower` collision is an unhandled
      // unique violation) and, since the refresh batches every clan into one
      // statement, took the whole batch down with it. The new holder could then
      // never enter the table at all, while its tag kept serving the dead
      // clan's page, and nothing healed: it is the stored row's existence that
      // stops us asking WG who holds the tag today.
      uniqueIndex(`${region}_clans_tag_lower_idx`)
        .on(t.tagLower)
        .where(sql`${t.isDisbanded} = false`),
      index(`${region}_clans_last_refreshed_at_idx`).on(t.lastRefreshedAt),
      // The rotation claims the portal half on its own column, so it needs the
      // same index the full-refresh stamp has.
      index(`${region}_clans_portal_refreshed_at_idx`).on(t.portalRefreshedAt),
      index(`${region}_clans_global_map_due_at_idx`).on(t.globalMapDueAt),
      // The stronghold cron's claim: `WHERE stronghold_due_at <= NOW() ORDER BY
      // stronghold_due_at LIMIT n`. Partial on live clans only, a disbanded
      // clan has nothing left to sample, and they are a large enough share to be
      // worth keeping out of the index.
      index(`${region}_clans_stronghold_due_idx`)
        .on(t.strongholdDueAt)
        .where(sql`${t.isDisbanded} = false`),
      // Tag prefix search (search dialog). `text_pattern_ops` makes
      // `tag_lower LIKE 'x%'` a range scan regardless of DB collation. It also
      // serves the equality lookup that resolves a tag, which the partial unique
      // index above cannot do on its own any more: that one excludes exactly the
      // archive rows the lookup falls back to. Measured rather than assumed, the
      // planner picks this index for `tag_lower = 'x'` and sorts the handful of
      // rows sharing the tag, so the archive needs no index of its own.
      index(`${region}_clans_tag_prefix_idx`).on(
        sql`${t.tagLower} text_pattern_ops`,
      ),
    ],
  );
}

export type ClansTable = ReturnType<typeof makeClansTable>;
export type Clan = ClansTable["$inferSelect"];
export type NewClan = ClansTable["$inferInsert"];

export const clansByRegion: Record<Region, ClansTable> = {
  [Region.EU]: makeClansTable(Region.EU),
  [Region.NA]: makeClansTable(Region.NA),
  [Region.ASIA]: makeClansTable(Region.ASIA),
  [Region.CN]: makeClansTable(Region.CN),
  [Region.RU]: makeClansTable(Region.RU),
};
