// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";
import { ownPosition } from "@/services/openapi/schemas";
import { maneuversPlayerEntry } from "@/app/api/[region]/maneuvers/schema.api";

/** The edition to place the signed-in player in. */
export const maneuversMeQuery = z.object({
  edition: z.string().optional().meta({
    description: "The edition, as the board's own `edition` (default the current one).",
  }),
});

/** Response of `GET /{region}/maneuvers/me`. */
export const ManeuversMeResponse = ownPosition.extend({
  player: maneuversPlayerEntry.nullable().meta({
    description:
      "The signed-in player as a player-board row, null when signed out, on another server, or holding no place in this edition.",
  }),
});
