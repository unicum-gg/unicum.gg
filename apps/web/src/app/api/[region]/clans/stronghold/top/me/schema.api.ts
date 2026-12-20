// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";
import { ownPosition } from "@/services/openapi/schemas";
import { strongholdLeaderboardEntry } from "@/app/api/[region]/clans/stronghold/top/schema.api";

/** Response of `GET /{region}/clans/stronghold/top/me`. */
export const StrongholdTopMeResponse = ownPosition.extend({
  in_clan: z.boolean().meta({
    description: "Whether the signed-in player is in a clan, which is what has a place here.",
  }),
  clan: strongholdLeaderboardEntry.nullable().meta({
    description:
      "The signed-in player's clan as a board row, null when signed out, on another server, clanless, or the clan is not on this board.",
  }),
});
