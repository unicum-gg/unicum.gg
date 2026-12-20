// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";
import { ownPosition } from "@/services/openapi/schemas";
import { onslaughtSummary } from "@/app/api/[region]/players/onslaught/schema.api";

/** Response of `GET /{region}/players/onslaught/me`. */
export const OnslaughtMeResponse = ownPosition.extend({
  player: onslaughtSummary.nullable().meta({
    description:
      "The signed-in player as a standings row, null when signed out, on another server, or holding no place this season.",
  }),
  season_id: z.string().nullable().meta({
    description: "The season the place is in.",
  }),
  lost: z
    .object({
      best_rank: z.number().int(),
      last_rank: z.number().int(),
    })
    .nullable()
    .meta({
      description:
        "A place the player held this season and has lost since, with the best and the last position it reached. Null otherwise.",
    }),
});
