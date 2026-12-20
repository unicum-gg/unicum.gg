// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { ownPosition } from "@/services/openapi/schemas";
import { marksSummary } from "@/app/api/[region]/players/marks/schema.api";

/** Response of `GET /{region}/players/marks/me`. */
export const PlayerMarksMeResponse = ownPosition.extend({
  player: marksSummary.nullable().meta({
    description:
      "The signed-in player as a board row, null when signed out, on another server, or not on this board.",
  }),
});
