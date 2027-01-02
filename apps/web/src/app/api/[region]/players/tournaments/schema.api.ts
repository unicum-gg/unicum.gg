// Co-located response schema. The `.api.ts` suffix is required so
// next-openapi-gen scans it (it scans route.ts + `.ts` files whose name
// contains "api"); a plain `schema.ts` resolves by name but builds empty.
import { z } from "zod";

/** One ranked player of the competitive rating board. */
export const competitivePlayerRow = z
  .object({
    rank: z.number().int().meta({ description: "Board position (1-based)." }),
    account_id: z.number(),
    nickname: z.string().meta({
      description: "Current nickname when we track the account, else the one on their newest roster.",
    }),
    clan_id: z.number().nullable().meta({
      description: "The clan the player entered the most rated matches under, not their clan today.",
    }),
    clan_tag: z.string().nullable(),
    clan_color: z.string().nullable(),
    rating: z.number().int().meta({
      description: "The conservative skill estimate, decayed to the board's computation for the days not played.",
    }),
    peak: z.number().int().meta({ description: "The best rating the player has held since being ranked." }),
    matches: z.number().int().meta({ description: "Rated tournament matches played." }),
    wins: z.number().int(),
    reliability: z.number().int().min(1).max(3).meta({
      description: "How far the rating can be trusted, from the match count: 1 under 30 matches, 2 under 100, 3 from 100.",
    }),
    last_match_at: z.string().meta({ description: "ISO time of the player's last rated match." }),
    last_tournament_id: z.number(),
    last_team_title: z.string().meta({ description: "The team name the player last played under." }),
    is_verified: z.boolean().optional(),
    is_supporter: z.boolean().optional(),
    twitch_login: z.string().nullable().optional(),
    tournament_wins: z.number().optional(),
    tournament_featured_wins: z.number().optional(),
    tournament_best_title: z.string().nullable().optional(),
    onslaught_best_tier: z.string().nullable().optional(),
    onslaught_best_rank: z.number().nullable().optional(),
    onslaught_seasons: z.number().optional(),
  })
  .meta({ id: "CompetitivePlayerRow", description: "A player of the competitive rating board." });

export const CompetitivePlayersResponse = z.object({
  format: z.string().meta({ description: "The tournament format rated, `onslaught` (7v7 Onslaught, tiers X and XI)." }),
  published: z.boolean().meta({
    description: "Whether a rating is published for this server. False on Asia, whose archive is too thin to rank anybody honestly.",
  }),
  computed_at: z.string().nullable().meta({ description: "ISO time of the nightly rebuild the board comes from." }),
  min_matches: z.number().int().meta({ description: "Rated matches a player needs to be ranked." }),
  active_days: z.number().int().meta({ description: "A player stays ranked while their last match is this many days old or less." }),
  players: z.array(competitivePlayerRow),
  forecast_record: z
    .object({
      since: z.string().meta({ description: "ISO start of the trailing year the record covers." }),
      matches: z.number().int().meta({ description: "Decided 7v7 Onslaught ties scored over that year." }),
      correct: z.number().int().meta({ description: "Of them, the ties the forecast's favourite won." }),
    })
    .nullable()
    .optional()
    .meta({
      description:
        "How often the rating's tournament forecast picks the winner: every decided tie scored against the forecast it had before its tournament began. Null where no rating is published or while fewer than 50 ties are scored.",
    }),
});
