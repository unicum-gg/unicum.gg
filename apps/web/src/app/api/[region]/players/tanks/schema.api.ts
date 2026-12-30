// Co-located response schema. The `.api.ts` suffix is required so
// next-openapi-gen scans it (it scans route.ts + `.ts` files whose name
// contains "api"); a plain `schema.ts` resolves by name but builds empty.
import { z } from "zod";

/** One row of the tanks board. */
export const tanksBoardSummary = z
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
      description:
        "WN7 over the last 30 days. Null for an account with no battle inside that window.",
    }),
    wn8_30d: z.number().nullable().meta({
      description:
        "WN8 over the last 30 days. Null for an account with no battle inside that window.",
    }),
    wnx_30d: z.number().nullable().meta({
      description:
        "WNX over the last 30 days. Null for an account with no battle inside that window.",
    }),
    battles_30d: z.number().nullable().meta({
      description: "Battles played over the last 30 days, behind the three ratings above.",
    }),
    tanks: z.number().meta({
      description:
        "Tanks the account has played at least one battle in, every tier, sold ones included: what Wargaming publishes about any account.",
    }),
    tanks_by_tier: z.array(z.number()).meta({
      description:
        "Tanks played per tier, index 0 holding tier 1. Every tier column the board draws is read out of this.",
    }),
    garage: z.number().nullable().meta({
      description:
        "Tanks the account holds today, from its verified garage (a Wargaming sign-in or the unicum.gg mod), never-played ones included. Null for an account with no verified garage. Not what the board ranks on.",
    }),
    garage_verified_at: z.string().datetime().nullable().meta({
      description: "The newest confirmation behind `garage`.",
    }),
    measured_at: z.string().datetime().meta({
      description: "When the account's tanks were last read.",
    }),
    languages: z.array(z.string()).meta({
      description:
        "Languages inferred from the account's clan history, dominant first. Empty for an account we hold no inference for.",
    }),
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
  .meta({
    id: "TanksBoardSummary",
    description: "Tanks leaderboard row.",
  });

/** One language present on the board, with how many accounts it holds. */
export const tanksBoardLanguageStats = z
  .object({
    code: z.string(),
    total: z.number(),
    strict: z.number().meta({
      description:
        "Accounts whose inferred set is exactly this language, with no co-dominant second one.",
    }),
  })
  .meta({ id: "TanksBoardLanguageStats" });

/** What the board is drawn from. */
export const tanksBoardCoverage = z
  .object({
    ranked: z.number().meta({
      description: "Accounts the board ranks: those whose tanks we have read.",
    }),
    tracked: z.number().meta({
      description: "Accounts that clear the board's battle floor at all.",
    }),
    verified: z.number().meta({
      description: "Accounts with a verified garage, the ones a `garage` figure exists for.",
    }),
    min_battles: z.number().meta({
      description: "Battles an account needs before it is ranked here.",
    }),
    newest: z.string().datetime().nullable(),
    oldest: z.string().datetime().nullable(),
  })
  .meta({ id: "TanksBoardCoverage" });

/** Response of `GET /{region}/players/tanks`. */
export const TanksBoardResponse = z.object({
  results: z.array(tanksBoardSummary),
  // The tiers the board draws a column for, ascending, served rather than
  // assumed because which tiers the game has is Wargaming's to decide.
  tiers: z.array(z.number()),
  // Counted over the very rows the board ranks, so a chip and the board agree.
  languages: z.array(tanksBoardLanguageStats),
  coverage: tanksBoardCoverage,
});
