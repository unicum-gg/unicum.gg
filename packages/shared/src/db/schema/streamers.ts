import {
  pgTable,
  text,
  bigint,
  boolean,
  integer,
  timestamp,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";

/**
 * Maps a WoT account to a Twitch channel, so the "top players streaming now"
 * surfaces can join live status to our ratings. Global table (Twitch identity
 * is region-agnostic) but each row points at one per-region WoT account.
 *
 * `id` is `${region}-${accountId}` — the same key shape Better Auth uses for the
 * user id, so a self-service Twitch link upserts the very row a curated seed
 * created. `verified` is true only for owner-confirmed links (Twitch OAuth);
 * curated seeds stay false.
 *
 * `twitch_login` is intentionally NOT unique: one streamer can play (and stream)
 * across several WoT accounts, so multiple rows may share a channel. The home
 * rail collapses them to one card per live channel, showing the most active
 * account (see `getLiveStreamers`).
 */
export const streamers = pgTable(
  "streamers",
  {
    id: text("id").primaryKey(),
    region: text("region").notNull(),
    accountId: bigint("account_id", { mode: "number" }).notNull(),
    // Canonical lowercase Twitch login (used for the Helix query and the embed).
    twitchLogin: text("twitch_login").notNull(),
    // Stable numeric Twitch user id; resolved lazily (logins can change).
    twitchUserId: text("twitch_user_id"),
    verified: boolean("verified").default(false).notNull(),
    // The channel's follower count, read from Helix with our app token by the
    // daily reconcile cron (the total is public; only the follower list needs
    // the broadcaster's own token). Null until first read. Rows sharing a
    // channel carry the same figure.
    followers: integer("followers"),
    followersAt: timestamp("followers_at", { withTimezone: true }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (t) => [index("streamers_twitch_login_idx").on(t.twitchLogin)],
);

/**
 * How many people were watching each WoT stream, one row per live channel per
 * five-minute instant, recorded by `streamer-live-sample-cron`.
 *
 * Twitch answers "who is live right now" and keeps nothing a stranger can read
 * back, so this sampling IS the history behind any "hours streamed" or
 * "average viewers" figure, exactly as `*_server_online` is for the servers
 * page: it starts the day the sampler first ran and cannot be backfilled.
 *
 * Keyed on the Twitch user id, which survives a rename, and floored to the
 * interval so a re-run rewrites an instant rather than doubling it. A channel
 * that is not live writes nothing, so a gap is "offline", never "zero viewers".
 */
export const streamerLiveSamples = pgTable(
  "streamer_live_samples",
  {
    twitchUserId: text("twitch_user_id").notNull(),
    sampledAt: timestamp("sampled_at", { withTimezone: true }).notNull(),
    viewers: integer("viewers").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.twitchUserId, t.sampledAt] }),
    index("streamer_live_samples_sampled_at_idx").on(t.sampledAt),
  ],
);
