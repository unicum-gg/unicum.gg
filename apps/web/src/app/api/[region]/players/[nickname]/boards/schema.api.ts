// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";

/** The player's place on the tanks board. */
export const playerBoardsTanksRank = z
  .object({
    rank: z.number().int().meta({ description: "1-based place, ties sharing one." }),
    ranked: z.number().int().meta({ description: "How many accounts the board ranks." }),
    tanks: z.number().int().meta({ description: "Tanks the player has played." }),
  })
  .meta({ id: "PlayerBoardsTanksRank" });

/** The player's place among the region's streamers. */
export const playerBoardsStreamerRank = z
  .object({
    rank: z.number().int().meta({ description: "1-based place by followers, ties sharing one." }),
    ranked: z.number().int().meta({ description: "How many channels the region's streamers board holds." }),
    followers: z.number().int(),
  })
  .meta({ id: "PlayerBoardsStreamerRank" });

/** Response of `GET /{region}/players/{nickname}/boards`. */
export const PlayerBoardsResponse = z.object({
  tanks: playerBoardsTanksRank.nullable().meta({
    description: "Null when the player is not within the tanks board's published top 1,000.",
  }),
  streamer: playerBoardsStreamerRank.nullable().meta({
    description: "Null when the player streams no channel we track.",
  }),
});
