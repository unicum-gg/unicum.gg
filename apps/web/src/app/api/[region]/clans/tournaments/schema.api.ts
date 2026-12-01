// Co-located response schema. The `.api.ts` suffix is required so
// next-openapi-gen scans it (it scans route.ts + `.ts` files whose name
// contains "api"); a plain `schema.ts` resolves by name but builds empty.
import { z } from "zod";
import { clanRankBadge } from "@/services/openapi/schemas";

/** One player of a clan's ranked lineup. */
export const competitiveClanLineupEntry = z
  .object({
    account_id: z.number(),
    nickname: z.string(),
    rating: z.number().int(),
    rank: z.number().int().meta({ description: "The player's place on the player board." }),
  })
  .meta({ id: "CompetitiveClanLineupEntry", description: "A player of a clan's ranked lineup." });

/** One clan of the competitive rating board. */
export const competitiveClanRow = z
  .object({
    rank: z.number().int(),
    clan_id: z.number(),
    tag: z.string(),
    name: z.string(),
    color: z.string(),
    emblem: z.string(),
    rating: z.number().int().meta({ description: "The mean rating of the clan's seven best ranked players." }),
    players: z.number().int().meta({ description: "Ranked players the clan holds, the lineup being the best seven." }),
    lineup: z.array(competitiveClanLineupEntry),
    badges: z.array(clanRankBadge).optional(),
    tournament_wins: z.number().optional(),
    tournament_featured_wins: z.number().optional(),
    tournament_best_title: z.string().nullable().optional(),
  })
  .meta({ id: "CompetitiveClanRow", description: "A clan of the competitive rating board." });

export const CompetitiveClansResponse = z.object({
  format: z.string().meta({ description: "The tournament format rated, `onslaught` (7v7 Onslaught, tiers X and XI)." }),
  published: z.boolean().meta({ description: "Whether a rating is published for this server. False on Asia." }),
  computed_at: z.string().nullable().meta({ description: "ISO time of the nightly rebuild the board comes from." }),
  lineup_size: z.number().int().meta({ description: "Ranked players a clan needs, and is rated on." }),
  clans: z.array(competitiveClanRow),
});
