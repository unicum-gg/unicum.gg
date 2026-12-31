// Co-located response schema (`.api.ts` so next-openapi-gen scans it). Its
// sub-schema is named after the endpoint: next-openapi-gen resolves local
// consts by NAME across files, so a bare `row` would be pointed at another's.
import { z } from "zod";

/** One row of the streamers board. */
export const streamersBoardRow = z
  .object({
    account_id: z.number(),
    nickname: z.string(),
    clan_tag: z.string().nullable(),
    clan_color: z.string().nullable(),
    battles: z.number(),
    wn7: z.number().nullable(),
    wn8: z.number().nullable(),
    wnx: z.number().nullable(),
    pr: z.number().nullable().meta({ description: "Personal Rating, Wargaming's own account figure." }),
    wtr: z.number().nullable().meta({ description: "World of Tanks Rating, Wargaming's own account figure." }),
    wn7_30d: z.number().nullable().meta({
      description: "WN7 over the last 30 days. Null for an account with no battle inside that window.",
    }),
    wn8_30d: z.number().nullable().meta({
      description: "WN8 over the last 30 days. Null for an account with no battle inside that window.",
    }),
    wnx_30d: z.number().nullable().meta({
      description: "WNX over the last 30 days. Null for an account with no battle inside that window.",
    }),
    battles_30d: z.number().nullable().meta({
      description: "Battles played over the last 30 days, behind the three ratings above.",
    }),
    last_battle_at: z.string().datetime().nullable(),
    twitch_login: z.string().meta({ description: "The Twitch channel, as its login." }),
    twitch_verified: z.boolean().meta({
      description: "True when the streamer confirmed the link through Twitch, false for one we added.",
    }),
    followers: z.number().nullable().meta({
      description: "The channel's Twitch followers, read daily. Null until first read.",
    }),
    hours_7d: z.number().meta({
      description: "Hours the channel was live on World of Tanks over the last 7 days, to the 5-minute sample.",
    }),
    avg_viewers_7d: z.number().nullable().meta({
      description: "Average viewers over those hours. Null for a channel not live in the window.",
    }),
    peak_viewers_7d: z.number().nullable().meta({
      description: "Most viewers seen at one sample over the window. Null for a channel not live in it.",
    }),
    is_verified: z.boolean().optional(),
    is_supporter: z.boolean().optional(),
    tournament_wins: z.number().optional(),
    tournament_featured_wins: z.number().optional(),
    tournament_best_title: z.string().nullable().optional(),
    onslaught_best_tier: z.string().nullable().optional(),
    onslaught_best_rank: z.number().nullable().optional(),
    onslaught_seasons: z.number().optional(),
  })
  .meta({ id: "StreamersBoardRow", description: "Streamers leaderboard row." });

/** Response of `GET /{region}/players/streamers`. */
export const StreamersBoardResponse = z.object({
  results: z.array(streamersBoardRow),
  stats_days: z.number().meta({ description: "The window the viewer columns cover, in days." }),
  viewers_since: z.string().datetime().nullable().meta({
    description:
      "When viewer sampling began. While it is more recent than `stats_days` ago, the viewer columns cover less than the window.",
  }),
  viewers_window_full: z.boolean().meta({
    description: "True once sampling has run for the whole `stats_days` window.",
  }),
});
