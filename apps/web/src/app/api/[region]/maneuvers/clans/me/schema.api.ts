// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";
import { ownPosition } from "@/services/openapi/schemas";
import { maneuversClanEntry } from "@/app/api/[region]/maneuvers/schema.api";

/** Response of `GET /{region}/maneuvers/clans/me`. */
export const ManeuversClansMeResponse = ownPosition.extend({
  in_clan: z.boolean().meta({
    description: "Whether the signed-in player is in a clan, which is what has a place here.",
  }),
  clan: maneuversClanEntry.nullable().meta({
    description:
      "The signed-in player's clan as a clan-board row, null when signed out, on another server, clanless, or the clan holds no place in this edition.",
  }),
});
