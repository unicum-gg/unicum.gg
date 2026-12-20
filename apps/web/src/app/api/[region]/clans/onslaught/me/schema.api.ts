// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";
import { ownPosition } from "@/services/openapi/schemas";
import { onslaughtClanRow } from "@/app/api/[region]/clans/onslaught/schema.api";

/** Response of `GET /{region}/clans/onslaught/me`. */
export const OnslaughtClansMeResponse = ownPosition.extend({
  in_clan: z.boolean().meta({
    description: "Whether the signed-in player is in a clan, which is what has a place here.",
  }),
  clan: onslaughtClanRow.nullable().meta({
    description:
      "The signed-in player's clan as a row of the season's Onslaught clan board, null when signed out, on another server, clanless, or the clan has no ranked player this season.",
  }),
});
