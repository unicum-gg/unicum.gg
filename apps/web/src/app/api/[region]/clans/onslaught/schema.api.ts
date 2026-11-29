// Co-located response schema. The `.api.ts` suffix is required so
// next-openapi-gen scans it (it scans route.ts + `.ts` files whose name
// contains "api"); a plain `schema.ts` resolves by name but builds empty.
import { z } from "zod";
import {
  onslaughtSeason,
  onslaughtSeasonRef,
} from "@/app/api/[region]/players/onslaught/schema.api";
import { clanRankBadge } from "@/services/openapi/schemas";

/** One clan of the Onslaught clan board: its ranked players, folded. */
export const onslaughtClanRow = z
  .object({
    place: z.number().int().meta({
      description:
        "Place on the board's own order: most ranked players, then most Legends, then the higher average rating.",
    }),
    clan_id: z.number().nullable().meta({
      description:
        "The clan behind the tag, null when the tag matches no clan we track.",
    }),
    tag: z.string(),
    color: z.string().nullable(),
    name: z.string().nullable(),
    emblem: z.string().nullable(),
    ranked: z.number().int().meta({
      description:
        "Players of the clan on the season's board, Legends and Champions together.",
    }),
    legends: z.number().int(),
    champions: z.number().int(),
    avg_rating: z.number().meta({
      description: "Mean rating points of those players, rounded.",
    }),
    battles: z.number().int().meta({
      description: "Battles those players fought in the mode, summed.",
    }),
    best_rank: z.number().int().meta({
      description: "Board position of the clan's best placed player.",
    }),
    best_account_id: z.number(),
    best_nickname: z.string(),
    badges: z.array(clanRankBadge).optional(),
    tournament_wins: z.number().optional(),
    tournament_featured_wins: z.number().optional(),
    tournament_best_title: z.string().nullable().optional(),
  })
  .meta({ id: "OnslaughtClanRow", description: "An Onslaught clan board row." });

export const OnslaughtClansResponse = z.object({
  season: onslaughtSeason.nullable(),
  seasons: z.array(onslaughtSeasonRef),
  clans: z.array(onslaughtClanRow),
  totals: z.object({
    ranked: z.number().int().meta({
      description: "Every ranked player of the season.",
    }),
    in_clan: z.number().int().meta({
      description: "Those of them who played it in a clan.",
    }),
  }),
});
