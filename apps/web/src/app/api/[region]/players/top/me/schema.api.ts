// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";
import { topPlayersRow } from "@/app/api/[region]/players/top/schema.api";

/** Response of `GET /{region}/players/top/me`. */
export const TopPlayersMeResponse = z.object({
  signed_in: z.boolean(),
  account_region: z.string().nullable().meta({
    description:
      "The server the signed-in account lives on. A position exists only when it is the region in the path.",
  }),
  player: topPlayersRow.nullable().meta({
    description:
      "The signed-in player as a leaderboard row, null when signed out, on another server, or not tracked yet.",
  }),
  rank: z.number().int().nullable().meta({
    description:
      "The player's place on the board asked for, ties sharing a place. Null while the player is below `min_battles`.",
  }),
  ranked: z.number().int().meta({
    description: "How many players that board ranks.",
  }),
  min_battles: z.number().int().meta({
    description: "The battle count a player must reach to be ranked: career battles on the lifetime board, battles at or above `min_tier` on a recent window.",
  }),
});
