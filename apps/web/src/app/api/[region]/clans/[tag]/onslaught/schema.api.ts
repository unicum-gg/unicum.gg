// Co-located response schema (`.api.ts` suffix is load-bearing for the generator).
//
// Sub-schemas are named after this endpoint: the generator resolves a schema's
// local consts by NAME across files.
import { z } from "zod";
import { onslaughtSeason, onslaughtSeasonRef } from "@/services/openapi/schemas";

const clanOnslaughtSeason = z
  .object({
    eventId: z.string(),
    codename: z.string().nullable(),
    seasonOrdinal: z.string().nullable(),
    endDate: z.string().nullable(),
    clans: z.number().int().meta({
      description: "Clans with a ranked player that season, the field the place is out of.",
    }),
    place: z.number().int(),
    ranked: z.number().int(),
    legends: z.number().int(),
    champions: z.number().int(),
    avg_rating: z.number(),
    battles: z.number().int(),
    best_rank: z.number().int().meta({
      description: "Board position of the clan's best placed player that season.",
    }),
    best_nickname: z.string(),
  })
  .meta({
    id: "ClanOnslaughtSeason",
    description: "Where the clan placed on one season's Onslaught clan board.",
  });

const clanOnslaughtMember = z
  .object({
    rank: z.number().int().meta({ description: "Position on the season's player board." }),
    accountId: z.number(),
    nickname: z.string().meta({
      description: "Current nickname, falling back to the one the board recorded.",
    }),
    rating: z.number().meta({ description: "Rating points." }),
    battles: z.number().int(),
    // The public crests, attached at the API boundary like every player list.
    isVerified: z.boolean(),
    isSupporter: z.boolean(),
    twitchLogin: z.string().nullable(),
    tournamentWins: z.number(),
    tournamentFeaturedWins: z.number(),
    tournamentBestTitle: z.string().nullable(),
    onslaughtBestTier: z.string().nullable(),
    onslaughtBestRank: z.number().nullable(),
    onslaughtSeasons: z.number(),
  })
  .meta({
    id: "ClanOnslaughtMember",
    description: "One of the clan's players on the season's Onslaught board.",
  });

export const ClanOnslaughtResponse = z.object({
  season: onslaughtSeason.nullable(),
  seasons: z.array(onslaughtSeasonRef),
  history: z.array(clanOnslaughtSeason).meta({
    description: "Every season the clan placed in, newest first. The selected season is the entry whose eventId matches `season`; absent when none of its players ranked.",
  }),
  members: z.array(clanOnslaughtMember).meta({
    description: "The clan's players on the selected season's board, in rank order.",
  }),
});
