import { createEnv } from "@t3-oss/env-core";
import * as z from "zod";

/**
 * Framework-agnostic env, shared by the Next app and the standalone worker.
 *
 * `NEXT_PUBLIC_APP_URL` is modelled as a real client var (via `clientPrefix`)
 * so `app-identity` can read it through `env` and it stays valid even when the
 * module is pulled into a browser bundle. That forces the explicit `runtimeEnv`
 * map below: env-core reads each key by computed access, and Turbopack only
 * inlines `process.env.NEXT_PUBLIC_*` on a STATIC member access, so a bare
 * `runtimeEnv: process.env` would hand env-core `undefined` on the client and
 * throw at init. Listing each var statically is exactly what `env-nextjs` does.
 */
export const env = createEnv({
  clientPrefix: "NEXT_PUBLIC_",
  server: {
    WARGAMING_APPLICATION_ID_EU: z.string(),
    WARGAMING_APPLICATION_ID_NA: z.string(),
    WARGAMING_APPLICATION_ID_ASIA: z.string(),
    // Optional, unlike the other three: China has no developer room that issues
    // application_ids, so we hold no key. Required the day one is granted, and
    // useless before `Region.CN` joins `REGIONS`.
    WARGAMING_APPLICATION_ID_CN: z.string().optional(),
    // Optional comma-separated egress targets to spread WG API + portal traffic
    // across per region (each gets its own G-Core per-IP rate budget). Each entry
    // is an `apps/proxy` CONNECT proxy URL (http://<gateway>:<port>) that pins a
    // whitelisted source IP on the host, or a bare source IP for host-network/local
    // runs. Unset = the single default egress. See packages/core wargaming/client.
    WG_EGRESS_EU: z.string().optional(),
    WG_EGRESS_NA: z.string().optional(),
    WG_EGRESS_ASIA: z.string().optional(),
    WG_EGRESS_CN: z.string().optional(),
    DATABASE_URL: z.url(),
    CRON_SECRET: z.string(),
    // Better Auth session/cookie signing + encryption key. Optional at the env
    // layer so the worker (which never loads the auth instance) boots without
    // it; the web asserts its presence where the auth instance is created.
    BETTER_AUTH_SECRET: z.string().optional(),
    // When set, live pub/sub + the WG cache/rate-limit fan out through Redis so
    // they are shared across processes/instances. Unset = in-process (dev).
    REDIS_URL: z.string().optional(),
    // The same Redis, reached the way `next build` can reach it. BuildKit runs
    // each build step in its own network sandbox, cut off from the Docker
    // network the Redis service lives on, so the internal hostname in
    // `REDIS_URL` does not resolve while building (see `getRedisClient`).
    // Unset = use `REDIS_URL` everywhere.
    REDIS_BUILD_URL: z.string().optional(),
    // Twitch app (Confidential client) for the "top players streaming" feature:
    // an app token polls live status, and users link their channel via OAuth.
    // Optional so the app + worker boot without it (feature degrades to off).
    TWITCH_CLIENT_ID: z.string().optional(),
    TWITCH_CLIENT_SECRET: z.string().optional(),
    // Discord application for the "Add to Discord" install flow (`/bot`): a
    // single OAuth2 authorization adds the bot to the user's server AND joins
    // them to our community server (`guilds.join`). All four are needed for the
    // flow; optional so the app/worker boot without them (the install button
    // hides and the routes 404 when unconfigured). `DISCORD_APP_ID` is the
    // public client id; the secret + bot token are real secrets.
    DISCORD_APP_ID: z.string().optional(),
    DISCORD_CLIENT_SECRET: z.string().optional(),
    DISCORD_BOT_TOKEN: z.string().optional(),
    DISCORD_GUILD_ID: z.string().optional(),
    // Channel id the site feedback widget posts to: submissions go out as an
    // embed via the bot (same bot-token REST as boost notifications, no webhook),
    // so the bot must be in that server. Web-only. Optional so the app/worker boot
    // without it and the feature degrades off when unset (the top-bar "Feedback"
    // button hides and `POST /api/feedback` 404s).
    DISCORD_FEEDBACK_CHANNEL_ID: z.string().optional(),
    // Channel id the changelog digest is posted to, by the same bot. Worker-only
    // (the cron writes it). Optional: unset means the cron doesn't schedule, so
    // a local `pnpm dev` never posts to Discord.
    DISCORD_CHANGELOG_CHANNEL_ID: z.string().optional(),
    // Channel id the mod's release notes are posted to. Its own channel and its
    // own variable rather than a second use of the one above, because the two
    // announce different products on different cadences and a reader follows
    // one without following the other. Worker-only, optional for the same
    // reason: unset means the cron doesn't schedule.
    DISCORD_MOD_CHANGELOG_CHANNEL_ID: z.string().optional(),
    // Channel id the bot's own changelog is posted to, written from the commits
    // that touched the bot. Worker-only, optional: unset means that feed
    // doesn't schedule.
    DISCORD_BOT_CHANGELOG_CHANNEL_ID: z.string().optional(),
    // The two game-change feeds: vehicle balance and map changes, live and on
    // the Common Test, each in a channel of its own because a reader follows
    // one without the other. Worker-only, optional: unset means that half of
    // the cron has nowhere to post and is skipped.
    DISCORD_TANK_CHANGES_CHANNEL_ID: z.string().optional(),
    DISCORD_MAP_CHANGES_CHANNEL_ID: z.string().optional(),
    // Where the portal's calendar entries are announced, one card per new
    // entry. Worker-only, optional: unset still publishes them as the server's
    // scheduled events, and only the cards are skipped.
    DISCORD_EVENTS_CHANNEL_ID: z.string().optional(),
    // Where a new fastest three marks on a vehicle is announced. Worker-only,
    // optional: unset means the cron doesn't schedule and the records wait.
    DISCORD_MARK_RECORDS_CHANNEL_ID: z.string().optional(),
    // The mods showcase: a forum where the bot keeps one post per mod the site
    // offers, and the two forums whose posts it gives a tag per mod. Bot-only,
    // optional: unset leaves the showcase alone.
    DISCORD_MODS_SHOWCASE_CHANNEL_ID: z.string().optional(),
    DISCORD_MODS_BUGS_CHANNEL_ID: z.string().optional(),
    DISCORD_MODS_IDEAS_CHANNEL_ID: z.string().optional(),
    // Where the bot thanks a member who starts boosting the server. Bot-only,
    // optional: unset thanks nobody, and the crest still follows the boost.
    DISCORD_BOOST_THANKS_CHANNEL_ID: z.string().optional(),
    // The roles each announcement pings, one per channel, so a member opts into
    // the updates they want rather than every post pinging the whole server.
    // Optional: unset posts without a ping, never with `@here`.
    DISCORD_WEBSITE_UPDATES_ROLE_ID: z.string().optional(),
    DISCORD_MOD_UPDATES_ROLE_ID: z.string().optional(),
    DISCORD_BOT_UPDATES_ROLE_ID: z.string().optional(),
    DISCORD_TANK_CHANGES_ROLE_ID: z.string().optional(),
    DISCORD_MAP_CHANGES_ROLE_ID: z.string().optional(),
    DISCORD_EVENTS_ROLE_ID: z.string().optional(),
    DISCORD_MARK_RECORDS_ROLE_ID: z.string().optional(),
    // Private channel the suggested tank videos queue up in, for moderation.
    // Read by the web (which posts the card) and the bot (which handles the
    // buttons). Optional: unset turns submissions off entirely rather than
    // accepting videos nobody would ever see to approve them.
    DISCORD_VIDEO_CHANNEL_ID: z.string().optional(),
    // Private channel the written tank opinions queue up in, for moderation.
    // Same two readers as the video one (the web posts the card, the bot handles
    // the buttons) and a separate channel because they are a different job: a
    // video is checked against what it claims, a review is read for abuse.
    // Optional: unset closes written opinions, and the stars keep working, since
    // they need no review.
    DISCORD_REVIEW_CHANNEL_ID: z.string().optional(),
    // Private channel the capture watchdog reports to. Worker-only. Optional,
    // and the watchdog still runs without it: the check is worth doing either
    // way, and unset simply means it says so in the logs rather than in a
    // channel, which is also what a local `pnpm dev` should do.
    DISCORD_ALERTS_CHANNEL_ID: z.string().optional(),
    // OpenAI key for the changelog writer (AI SDK). Optional, same reason:
    // no key, no cron. Worker-only.
    OPENAI_API_KEY: z.string().optional(),
    // The translator's own key (`scripts/generate-translations.ts`), so the two
    // uses can be billed, rate-limited and revoked apart: the changelog writes
    // one message a day from a worker, the translator writes a few hundred files
    // in a burst from CI. Falls back to OPENAI_API_KEY when unset, which is what
    // a checkout with one key does. Never read at runtime, only by the script.
    OPENAI_API_KEY_TRANSLATIONS: z.string().optional(),
    // CheaperInference keys for the AI chat, one per tier so each carries its
    // own model allowlist and monthly budget on the provider's side: that
    // budget is the ceiling no bug of ours can cross. FREE is restricted to the
    // zero-priced models, SUPPORTERS to the paid ones. Web-only. Optional:
    // unset closes the matching tier rather than failing the boot.
    CHEAPER_INFERENCE_API_KEY_FREE: z.string().optional(),
    CHEAPER_INFERENCE_API_KEY_SUPPORTERS: z.string().optional(),
    /** The weekly changelog writer's own key (worker). */
    CHEAPER_INFERENCE_API_KEY_CHANGELOG: z.string().optional(),
    // Private channel every AI chat exchange is posted to (question, answer,
    // model, cost), so the people running the site can read what is asked and
    // improve the assistant. Web-only. Optional: unset posts nothing. The
    // privacy policy says the conversations are read, which is what makes
    // posting them honest.
    DISCORD_CHAT_LOG_CHANNEL_ID: z.string().optional(),
    // Cron expression for the changelog digest, so the cadence can move (daily
    // now, Thursdays later) without a deploy. Unset = the daily default.
    CHANGELOG_CRON: z.string().optional(),
    // Cron expression for the mod's release announcer. Its own variable because
    // it is a poll rather than a slot: a release is cut when it is ready, so
    // this one answers "how soon after a release does the channel hear about
    // it", which is a different question from the digest's "when is a good hour
    // to post". Unset = the default below.
    MOD_CHANGELOG_CRON: z.string().optional(),
    // Cron expression for the bot's changelog. Unset = Thursdays at 18:30.
    BOT_CHANGELOG_CRON: z.string().optional(),
    // Role id granted to active supporters who claim it (via the bot) in our
    // guild. Web and worker. Optional so the app/worker boot without it; the claim
    // button hides and the routes 404 when unset. The bot must have Manage Roles
    // and sit above this role in the hierarchy.
    DISCORD_SUPPORTER_ROLE_ID: z.string().optional(),
    // The metal worn on top of it once the pledge has lasted 3, 6 and 12
    // months, the crest's own tiers. Web and worker (the daily pass moves a
    // supporter up). Each is optional on its own: an unset one is just not
    // worn, the base role still is. Same hierarchy rule as above.
    DISCORD_SUPPORTER_BRONZE_ROLE_ID: z.string().optional(),
    DISCORD_SUPPORTER_SILVER_ROLE_ID: z.string().optional(),
    DISCORD_SUPPORTER_GOLD_ROLE_ID: z.string().optional(),
    // The server roles a linked member wears beside their `Nickname [EU]`
    // (`@unicum.gg/core/discord/member-identity`). All three or the feature is
    // off. The bot needs Manage Nicknames and Manage Roles, above these roles.
    DISCORD_EU_ROLE_ID: z.string().optional(),
    DISCORD_NA_ROLE_ID: z.string().optional(),
    DISCORD_ASIA_ROLE_ID: z.string().optional(),
    // China's, on its own: optional where the three above are required, since
    // the realm was served before the server had a role for it. Unset, a CN
    // member is still renamed `Nickname [CN]` and simply wears no server role.
    DISCORD_CN_ROLE_ID: z.string().optional(),
    // Stripe (support subscriptions). Web-only. Optional so the worker/bot boot
    // without them and the feature degrades off when unset (subscribe button
    // hidden). PRODUCT_ID is the "unicum.gg Support" product the pay-what-you-want
    // recurring price is created against at checkout.
    STRIPE_SECRET_KEY: z.string().optional(),
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    STRIPE_PRODUCT_ID: z.string().optional(),
    // UniRateAPI key for the live EUR exchange rates the money figures are
    // displayed with. Web-only. Optional so the worker/bot boot without it and
    // the conversion degrades to showing euros rather than to a stale rate.
    UNIRATE_API_KEY: z.string().optional(),
    // Object storage for the `.wotreplay` archive: a Garage bucket on our own
    // host today, any S3 provider the day it outgrows the disk. Web + worker.
    // All optional and read as a set: unset means the upload endpoint refuses
    // politely and the mod stops offering files, which is what a local
    // `pnpm dev` without a bucket should do. A half-filled set is a
    // misconfiguration and is treated as unset rather than as a reason to
    // crash, because the thing it would take down is the whole site.
    // ENDPOINT is an origin with no trailing slash, and should be the INTERNAL
    // one in production: web, worker and the bucket share a Docker network, so
    // nothing needs to leave the host.
    REPLAY_S3_ENDPOINT: z.string().optional(),
    REPLAY_S3_BUCKET: z.string().optional(),
    // Garage names its region `garage`; a move to Scaleway would say `fr-par`.
    // It is part of the signature, so a wrong value is a 403, not a 404.
    REPLAY_S3_REGION: z.string().optional(),
    REPLAY_S3_KEY_ID: z.string().optional(),
    REPLAY_S3_SECRET: z.string().optional(),
  },
  client: {
    NEXT_PUBLIC_APP_URL: z.url(),
  },
  runtimeEnv: {
    WARGAMING_APPLICATION_ID_EU: process.env.WARGAMING_APPLICATION_ID_EU,
    WARGAMING_APPLICATION_ID_NA: process.env.WARGAMING_APPLICATION_ID_NA,
    WARGAMING_APPLICATION_ID_ASIA: process.env.WARGAMING_APPLICATION_ID_ASIA,
    WARGAMING_APPLICATION_ID_CN: process.env.WARGAMING_APPLICATION_ID_CN,
    WG_EGRESS_EU: process.env.WG_EGRESS_EU,
    WG_EGRESS_NA: process.env.WG_EGRESS_NA,
    WG_EGRESS_ASIA: process.env.WG_EGRESS_ASIA,
    WG_EGRESS_CN: process.env.WG_EGRESS_CN,
    DATABASE_URL: process.env.DATABASE_URL,
    CRON_SECRET: process.env.CRON_SECRET,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    REDIS_URL: process.env.REDIS_URL,
    REDIS_BUILD_URL: process.env.REDIS_BUILD_URL,
    TWITCH_CLIENT_ID: process.env.TWITCH_CLIENT_ID,
    TWITCH_CLIENT_SECRET: process.env.TWITCH_CLIENT_SECRET,
    DISCORD_APP_ID: process.env.DISCORD_APP_ID,
    DISCORD_CLIENT_SECRET: process.env.DISCORD_CLIENT_SECRET,
    DISCORD_BOT_TOKEN: process.env.DISCORD_BOT_TOKEN,
    DISCORD_GUILD_ID: process.env.DISCORD_GUILD_ID,
    DISCORD_FEEDBACK_CHANNEL_ID: process.env.DISCORD_FEEDBACK_CHANNEL_ID,
    DISCORD_CHANGELOG_CHANNEL_ID: process.env.DISCORD_CHANGELOG_CHANNEL_ID,
    DISCORD_MOD_CHANGELOG_CHANNEL_ID:
      process.env.DISCORD_MOD_CHANGELOG_CHANNEL_ID,
    DISCORD_BOT_CHANGELOG_CHANNEL_ID:
      process.env.DISCORD_BOT_CHANGELOG_CHANNEL_ID,
    DISCORD_TANK_CHANGES_CHANNEL_ID: process.env.DISCORD_TANK_CHANGES_CHANNEL_ID,
    DISCORD_MAP_CHANGES_CHANNEL_ID: process.env.DISCORD_MAP_CHANGES_CHANNEL_ID,
    DISCORD_EVENTS_CHANNEL_ID: process.env.DISCORD_EVENTS_CHANNEL_ID,
    DISCORD_MARK_RECORDS_CHANNEL_ID: process.env.DISCORD_MARK_RECORDS_CHANNEL_ID,
    DISCORD_MODS_SHOWCASE_CHANNEL_ID: process.env.DISCORD_MODS_SHOWCASE_CHANNEL_ID,
    DISCORD_MODS_BUGS_CHANNEL_ID: process.env.DISCORD_MODS_BUGS_CHANNEL_ID,
    DISCORD_MODS_IDEAS_CHANNEL_ID: process.env.DISCORD_MODS_IDEAS_CHANNEL_ID,
    DISCORD_BOOST_THANKS_CHANNEL_ID: process.env.DISCORD_BOOST_THANKS_CHANNEL_ID,
    DISCORD_WEBSITE_UPDATES_ROLE_ID:
      process.env.DISCORD_WEBSITE_UPDATES_ROLE_ID,
    DISCORD_MOD_UPDATES_ROLE_ID: process.env.DISCORD_MOD_UPDATES_ROLE_ID,
    DISCORD_BOT_UPDATES_ROLE_ID: process.env.DISCORD_BOT_UPDATES_ROLE_ID,
    DISCORD_TANK_CHANGES_ROLE_ID: process.env.DISCORD_TANK_CHANGES_ROLE_ID,
    DISCORD_MAP_CHANGES_ROLE_ID: process.env.DISCORD_MAP_CHANGES_ROLE_ID,
    DISCORD_EVENTS_ROLE_ID: process.env.DISCORD_EVENTS_ROLE_ID,
    DISCORD_MARK_RECORDS_ROLE_ID: process.env.DISCORD_MARK_RECORDS_ROLE_ID,
    DISCORD_ALERTS_CHANNEL_ID: process.env.DISCORD_ALERTS_CHANNEL_ID,
    DISCORD_VIDEO_CHANNEL_ID: process.env.DISCORD_VIDEO_CHANNEL_ID,
    DISCORD_REVIEW_CHANNEL_ID: process.env.DISCORD_REVIEW_CHANNEL_ID,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    OPENAI_API_KEY_TRANSLATIONS: process.env.OPENAI_API_KEY_TRANSLATIONS,
    CHEAPER_INFERENCE_API_KEY_FREE: process.env.CHEAPER_INFERENCE_API_KEY_FREE,
    CHEAPER_INFERENCE_API_KEY_SUPPORTERS:
      process.env.CHEAPER_INFERENCE_API_KEY_SUPPORTERS,
    CHEAPER_INFERENCE_API_KEY_CHANGELOG: process.env.CHEAPER_INFERENCE_API_KEY_CHANGELOG,
    DISCORD_CHAT_LOG_CHANNEL_ID: process.env.DISCORD_CHAT_LOG_CHANNEL_ID,
    CHANGELOG_CRON: process.env.CHANGELOG_CRON,
    MOD_CHANGELOG_CRON: process.env.MOD_CHANGELOG_CRON,
    BOT_CHANGELOG_CRON: process.env.BOT_CHANGELOG_CRON,
    DISCORD_SUPPORTER_ROLE_ID: process.env.DISCORD_SUPPORTER_ROLE_ID,
    DISCORD_SUPPORTER_BRONZE_ROLE_ID: process.env.DISCORD_SUPPORTER_BRONZE_ROLE_ID,
    DISCORD_SUPPORTER_SILVER_ROLE_ID: process.env.DISCORD_SUPPORTER_SILVER_ROLE_ID,
    DISCORD_SUPPORTER_GOLD_ROLE_ID: process.env.DISCORD_SUPPORTER_GOLD_ROLE_ID,
    DISCORD_EU_ROLE_ID: process.env.DISCORD_EU_ROLE_ID,
    DISCORD_NA_ROLE_ID: process.env.DISCORD_NA_ROLE_ID,
    DISCORD_ASIA_ROLE_ID: process.env.DISCORD_ASIA_ROLE_ID,
    DISCORD_CN_ROLE_ID: process.env.DISCORD_CN_ROLE_ID,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
    STRIPE_PRODUCT_ID: process.env.STRIPE_PRODUCT_ID,
    UNIRATE_API_KEY: process.env.UNIRATE_API_KEY,
    REPLAY_S3_ENDPOINT: process.env.REPLAY_S3_ENDPOINT,
    REPLAY_S3_BUCKET: process.env.REPLAY_S3_BUCKET,
    REPLAY_S3_REGION: process.env.REPLAY_S3_REGION,
    REPLAY_S3_KEY_ID: process.env.REPLAY_S3_KEY_ID,
    REPLAY_S3_SECRET: process.env.REPLAY_S3_SECRET,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },
  emptyStringAsUndefined: true,
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
});
